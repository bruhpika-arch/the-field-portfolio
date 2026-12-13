"use client";

import { useField } from "@/components/field-provider";
import { useReducedMotion } from "@/hooks/useEnvironment";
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
    value: "normal",
    label: "NORMAL",
    detail: "Full motion, always on",
  },
  {
    value: "reduced",
    label: "REDUCED",
    detail: "Still motion override",
  },
  {
    value: "off",
    label: "OFF",
    detail: "Static site override: no canvas or effects",
  },
];

/** Four legible motion settings. NORMAL performs by default; AUTO follows the
 *  OS live; REDUCED and OFF are explicit overrides. The provider owns
 *  persistence and the only `document[data-motion]` write — this control
 *  reports the visitor's choice. */
export function MotionToggle() {
  const { state, setMotionPreference } = useField();
  const preference = state.motionPreference;
  const osReduced = useReducedMotion();
  const deviceMotion = osReduced ? "reduced" : "full";
  const followsOS = preference === "auto";

  return (
    <div className="field-motion" role="group" aria-label="Motion setting">
      <span className="field-motion__caption field-mono" aria-hidden="true">
        MOTION
      </span>
      <div className="field-motion__options">
        {OPTIONS.map((option) => {
          const selected = preference === option.value;
          const follows = option.value === "auto";
          const description = follows
            ? `${option.detail} — device is set to ${deviceMotion} motion`
            : `${option.detail} — manual override`;
          return (
            <button
              key={option.value}
              type="button"
              className="field-motion__option"
              aria-pressed={selected}
              aria-label={`${option.label}: ${description}`}
              onClick={() => setMotionPreference(option.value)}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      <span className="field-motion__status field-mono" aria-hidden="true">
        {followsOS
          ? `AUTO · OS ${deviceMotion.toUpperCase()}`
          : preference === "normal"
            ? "NORMAL · FULL"
            : `${preference.toUpperCase()} · OVERRIDE`}
      </span>
    </div>
  );
}
