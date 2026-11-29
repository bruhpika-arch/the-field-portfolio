"use client";

import { useEffect, useRef } from "react";
import { useField } from "@/components/field-provider";

/** Names from MOTION_DIRECTION §2. Non-essential HUD mirror of the shared
 *  phase signal; it never drives focus, scroll or DOM text visibility. */
const PHASES = [
  "THRESHOLD",
  "OBSERVATION",
  "CALIBRATION",
  "STATIONS",
  "PROFILE",
  "SIGNAL",
] as const;

/** Same edges as the manager-owned bus. Used only in reduced motion, where
 *  the scene ticker is intentionally stopped, to settle the HUD instantly. */
const BANDS = [0.06, 0.22, 0.42, 0.68, 0.86] as const;
const phaseFromProgress = (progress: number) => {
  let phase = 0;
  for (const edge of BANDS) if (progress >= edge) phase += 1;
  return phase;
};

/** Real DOM anchors for the six bands, in phase order (see app/page.tsx). */
const ANCHOR_IDS = [
  "phase-threshold",
  "phase-observation",
  "phase-calibration",
  "phase-stations",
  "phase-profile",
  "phase-signal",
] as const;

/** Mirrors `motionBus.signals.phase` into the fixed rail. The bus is read in
 *  rAF; DOM writes happen only when the phase changes (≤10 Hz), never as React
 *  state. Reduced motion uses the same synchronous end state with no animation. */
export function PhaseReadout() {
  const { state, motionBus } = useField();
  const rootRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const full = root.querySelector<HTMLElement>("[data-phase-full]");
    const short = root.querySelector<HTMLElement>("[data-phase-short]");
    const reduced = state.motion === "reduced";
    const current = () =>
      reduced
        ? phaseFromProgress(motionBus.signals.scrollProgress)
        : motionBus.signals.phase;

    const paint = (phase: number) => {
      const index = Math.min(PHASES.length - 1, Math.max(0, phase));
      const label = PHASES[index];
      const number = String(index).padStart(2, "0");
      root.dataset.phase = String(index);
      root.setAttribute("aria-label", `Phase ${number}: ${label}`);
      if (full) full.textContent = `PHASE ${number} / ${label}`;
      if (short) short.textContent = `P${number} ${label}`;

      // Same ≤10 Hz, DOM-only write path: exactly one phase anchor is current.
      for (const id of ANCHOR_IDS) {
        document.getElementById(id)?.removeAttribute("aria-current");
      }
      document.getElementById(ANCHOR_IDS[index])?.setAttribute(
        "aria-current",
        "step",
      );
    };

    // The first write also waits for a frame: mutating the server-rendered
    // anchors inside the effect itself can race with React hydration.
    let frame = 0;
    let first = true;
    let lastWrite = 0;
    let lastPhase = current();

    const tick = (now: number) => {
      frame = window.requestAnimationFrame(tick);
      if (!first && now - lastWrite < 100) return;
      const phase = current();
      if (!first && phase === lastPhase) return;
      first = false;
      lastWrite = now;
      lastPhase = phase;
      paint(phase);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [motionBus, state.motion]);

  return (
    <span className="field-mono field-rail__phase" ref={rootRef} data-phase="0">
      <span
        className="field-rail__phase-full"
        data-phase-full
      >
        PHASE 00 / THRESHOLD
      </span>
      <span
        className="field-rail__phase-short"
        data-phase-short
      >
        P00 THRESHOLD
      </span>
    </span>
  );
}
