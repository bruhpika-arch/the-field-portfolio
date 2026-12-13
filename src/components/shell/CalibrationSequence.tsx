"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { animate } from "animejs";
import { useField } from "@/components/field-provider";
import { FIELD_PATH, SWARM_SEEN_KEY } from "@/lib/swarm-shared";

/** Handoff time of the DOM arrival readout. It lets the 3D agent's GSAP
 *  arrival (≤3.75 s, including its final calibration beat and field-boot
 *  sweep) finish before the handoff, while staying under the 4 s cap in
 *  MOTION_DIRECTION §3. SKIP still ends the arrival immediately at any time. */
const HANDOFF_MS = 3600;

const interactiveSelector =
  'a[href], button, input, textarea, select, [contenteditable="true"], [role="button"]';

/**
 * Non-modal arrival readout rendered inside the lower rail's reserved slot.
 * It is present in the first paint (no loader overlay), never moves focus or
 * locks scroll, and hands off with `skipArrival()` on completion, SKIP click,
 * Enter or Escape. Reduced motion renders no scan and starts no timer.
 */
export function CalibrationSequence() {
  const { state, skipArrival } = useField();
  const pathname = usePathname();
  const scanRef = useRef<HTMLSpanElement>(null);
  const done = state.calibrationDone;
  const reduced = state.motion === "reduced";
  const suppressed = done || reduced || pathname !== FIELD_PATH;

  const skip = useCallback(() => {
    skipArrival();
  }, [skipArrival]);

  useEffect(() => {
    if (done) return;
    // Reduced motion and deep links settle immediately, with no scan or timer.
    // A first visit also belongs to the FX-10 swarm construction, which owns
    // the opening choreography and its own SKIP control; running the V2
    // calibration scan at the same time stacks two intro systems in the rail
    // and over the hero. Yield to the swarm on that first visit only — and
    // yield WITHOUT skip(): the swarm is the master clock and gates the 3D
    // arrival, so settling calibration here would jump the instrument to
    // its final state before the Engineer cursor ever connects. The swarm
    // SKIP (same rail slot, CSS-hidden calibration) settles both systems.
    let swarmPending = false;
    if (pathname === FIELD_PATH) {
      try {
        swarmPending = window.localStorage.getItem(SWARM_SEEN_KEY) !== "1";
      } catch {
        swarmPending = false;
      }
    }
    if (pathname !== FIELD_PATH || reduced) {
      skip();
      return;
    }
    if (swarmPending) return;

    const scan = scanRef.current;
    const sequence = scan
      ? animate(scan, {
          scaleX: [0, 1],
          duration: HANDOFF_MS,
          ease: "linear",
        })
      : null;
    const timer = window.setTimeout(skip, HANDOFF_MS);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== "Escape") return;
      const target = event.target as HTMLElement | null;
      const onControl = Boolean(target?.closest?.(interactiveSelector));
      const overlayOpen = Boolean(
        document.querySelector(
          '.field-index[data-open="true"] [role="dialog"][aria-modal="true"]',
        ),
      );

      // Enter on a control belongs to that control; Escape on the INDEX
      // overlay belongs to the overlay's own focus-restore handler.
      if ((event.key === "Enter" && onControl) || (event.key === "Escape" && overlayOpen)) {
        return;
      }
      skip();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      sequence?.pause();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [done, reduced, pathname, skip]);

  if (suppressed) return null;

  return (
    <span className="field-calibration" role="status" aria-live="polite">
      <span className="field-calibration__label">
        <span className="field-calibration__label--long">CALIBRATING</span>
        <span className="field-calibration__label--short">CAL</span>
      </span>
      <span className="field-calibration__track" aria-hidden="true">
        <span className="field-calibration__scan" ref={scanRef} />
      </span>
      <button type="button" className="field-calibration__skip" onClick={skip}>
        SKIP
      </button>
    </span>
  );
}
