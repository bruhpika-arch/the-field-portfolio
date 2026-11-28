"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { animate } from "animejs";
import { useField } from "@/components/field-provider";

/**
 * Brief arrival readout (900 ms). It is portalled into the lower rail's
 * reserved slot, so it is non-modal, never traps focus or scroll and never
 * overlaps the scene or editorial copy. It is skipped outright for reduced
 * motion and can be dismissed at any time with the Skip control.
 */
export function CalibrationSequence() {
  const { state, setCalibrationDone } = useField();
  const scanRef = useRef<HTMLSpanElement>(null);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const suppressed = state.calibrationDone || state.motion === "reduced";

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const target = document.getElementById("field-calibration-slot");
      setSlot((current) => (current === target ? current : target));
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (suppressed) {
      if (!state.calibrationDone) setCalibrationDone(true);
      return;
    }
    const scan = scanRef.current;
    const sequence = scan
      ? animate(scan, { scaleX: [0, 1], duration: 900, easing: "linear" })
      : null;
    const timer = window.setTimeout(() => setCalibrationDone(true), 900);
    return () => {
      window.clearTimeout(timer);
      sequence?.pause();
    };
  }, [suppressed, state.calibrationDone, setCalibrationDone, slot]);

  if (suppressed || !slot) return null;

  return createPortal(
    <span className="field-calibration" role="status" aria-live="polite">
      <span className="field-calibration__label">
        <span className="field-calibration__label--long">CALIBRATING</span>
        <span className="field-calibration__label--short">CAL</span>
      </span>
      <span className="field-calibration__track" aria-hidden="true">
        <span className="field-calibration__scan" ref={scanRef} />
      </span>
      <button
        type="button"
        className="field-calibration__skip"
        onClick={() => setCalibrationDone(true)}
      >
        SKIP
      </button>
    </span>,
    slot,
  );
}
