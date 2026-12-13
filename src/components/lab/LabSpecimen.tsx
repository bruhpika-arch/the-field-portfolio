"use client";

import { useState } from "react";
import { ThermalEnvironment } from "@/components/research/ThermalEnvironment";
import { useField } from "@/components/field-provider";
import styles from "./lab.module.css";

/**
 * THE LAB specimen bench: the production thermal cross-section instrument
 * (`ThermalEnvironment`) with its documented-layers explode control.
 * In REDUCED/OFF the strata settle instantly to the toggled state; the
 * illustrative-geometry caveat and every documented annotation stay in
 * the DOM throughout. No dataset is invented here.
 */
export function LabSpecimen() {
  const [exploded, setExploded] = useState(false);
  const { state } = useField();
  const animated = state.motion === "full" && !state.motionOff;

  return (
    <div>
      <div className={styles.specimenBar}>
        <p className={styles.specimenStatus} role="status">
          {exploded
            ? "Exploded — documented illustrative strata separated"
            : "Assembled — pouch-cell cross-section at rest"}
          {animated ? "" : " · static in reduced/off motion"}
        </p>
        <button
          type="button"
          className={styles.explodeButton}
          aria-pressed={exploded}
          onClick={() => setExploded((value) => !value)}
        >
          {exploded ? "Reassemble specimen" : "Exploded view"}
        </button>
      </div>
      <ThermalEnvironment exploded={exploded} />
    </div>
  );
}
