"use client";

import { useEffect, useRef } from "react";
import { animate } from "animejs";
import { useField } from "@/components/field-provider";

/**
 * Brief arrival readout. It is deliberately non-modal: no scroll lock, no
 * focus trap and pointer-events only on the Skip control, so the underlying
 * content stays reachable throughout. Reduced motion resolves immediately.
 */
export function CalibrationSequence() {
  const { state, setCalibrationDone } = useField();
  const scanRef = useRef<HTMLSpanElement>(null);
  const suppressed = state.calibrationDone || state.motion === "reduced";

  useEffect(() => {
    if (suppressed) {
      if (!state.calibrationDone) setCalibrationDone(true);
      return;
    }
    const scan = scanRef.current;
    const sequence = scan
      ? animate(scan, { scaleX: [0, 1], duration: 1500, easing: "linear" })
      : null;
    const timer = window.setTimeout(() => setCalibrationDone(true), 1500);
    return () => {
      window.clearTimeout(timer);
      sequence?.pause();
    };
  }, [suppressed, state.calibrationDone, setCalibrationDone]);

  if (suppressed) return null;

  return (
    <div className="field-calibration" role="status" aria-live="polite">
      <div className="field-calibration__row">
        <span className="field-mono field-calibration__system">FIELD SYSTEM / HBK</span>
        <span className="field-mono field-calibration__status">●</span>
      </div>
      <p className="field-calibration__message">INITIALISING OBSERVATION FIELD</p>
      <div className="field-calibration__track" aria-hidden="true">
        <span className="field-calibration__scan" ref={scanRef} />
      </div>
      <button
        type="button"
        className="field-calibration__skip"
        onClick={() => setCalibrationDone(true)}
      >
        SKIP SEQUENCE
      </button>
    </div>
  );
}
