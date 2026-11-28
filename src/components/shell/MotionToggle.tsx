"use client";

import { useEffect } from "react";
import { useField } from "@/components/field-provider";

/** Switches the instrument between full and reduced interface motion. */
export function MotionToggle() {
  const { state, setMotion } = useField();
  const reduced = state.motion === "reduced";

  useEffect(() => {
    document.documentElement.dataset.motion = state.motion;
  }, [state.motion]);

  return (
    <button
      type="button"
      className="field-motion-toggle"
      aria-pressed={reduced}
      aria-label={
        reduced
          ? "Motion reduced. Activate to restore full motion."
          : "Full motion. Activate to reduce motion."
      }
      onClick={() => setMotion(reduced ? "full" : "reduced")}
    >
      <span className="field-motion-toggle__dot" aria-hidden="true" />
      <span>MOTION / {reduced ? "REDUCED" : "FULL"}</span>
    </button>
  );
}
