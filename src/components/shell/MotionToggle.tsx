"use client";

import { useField } from "@/components/field-provider";
import type { MotionPreference } from "@/types";

const OPTIONS: ReadonlyArray<{
  value: MotionPreference;
  label: string;
  detail: string;
}> = [
  {
    value: "auto",
    label: "AUTO",
    detail: "Follow the device setting",
  },
  {
    value: "full",
    label: "FULL",
    detail: "Full motion override",
  },
  {
    value: "reduced",
    label: "REDUCED",
    detail: "Still, reduced motion override",
  },
];

/** Three-option motion setting. The provider owns persistence and the single
 *  document[data-motion] write; this control only reports the visitor's choice. */
export function MotionToggle() {
  const { state, setMotionPreference } = useField();
  const preference = state.motionPreference;
  const deviceMotion = state.motion === "reduced" ? "REDUCED" : "FULL";

  return (
    <div className="field-motion" role="group" aria-label="Motion setting">
      <span className="field-motion__caption field-mono" aria-hidden="true">
        MOTION
      </span>
      <div className="field-motion__options">
        {OPTIONS.map((option) => {
          const selected = preference === option.value;
          const description =
            option.value === "auto"
              ? `${option.detail} — device is set to ${deviceMotion.toLowerCase()} motion`
              : option.detail;
          return (
            <button
              key={option.value}
              type="button"
              className="field-motion__option"
              aria-pressed={selected}
              aria-label={`${option.label}: ${description}${selected ? " (selected)" : ""}`}
              onClick={() => setMotionPreference(option.value)}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      <span className="field-motion__status field-mono" aria-hidden="true">
        {preference === "auto"
          ? `AUTO · OS ${deviceMotion}`
          : `${preference.toUpperCase()} · OVERRIDE`}
      </span>
    </div>
  );
}
