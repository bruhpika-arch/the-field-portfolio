"use client";

import { useState } from "react";
import {
  coolingScenarios,
  documentedThermalDatasets,
  materials,
  thermalConditions,
  unavailableThermalSeries,
} from "@/data/thermal";
import { DataUnavailable } from "./DataUnavailable";
import { ThermalChart } from "./ThermalChart";
import styles from "./research.module.css";

type MaterialSelection = "si-c" | "graphite" | "comparison";

const materialOptions: { id: MaterialSelection; label: string }[] = [
  { id: "si-c", label: "Si-C" },
  { id: "graphite", label: "Graphite" },
  { id: "comparison", label: "Comparison" },
];

/**
 * Thermal-field instrument. Only repository-documented properties and
 * documented example console output are plotted; all other series are
 * explicitly unavailable.
 */
export function ThermalEnvironment() {
  const [material, setMaterial] = useState<MaterialSelection>("comparison");
  const [datasetId, setDatasetId] = useState(documentedThermalDatasets[0].id);
  const dataset =
    documentedThermalDatasets.find((item) => item.id === datasetId) ??
    documentedThermalDatasets[0];
  const labels =
    material === "comparison" ? undefined : materials.filter((m) => m.id === material).map((m) => m.label);

  const consoleLines = materials
    .filter((m) => m.documentedThrottle)
    .map((m) => {
      const t = m.documentedThrottle;
      return `${m.label.padEnd(10)} ${t?.convection}  ${t?.state} at t = ${t?.onsetSeconds} s, T_core = ${t?.coreTemperatureC} °C`;
    });

  return (
    <div className={styles.thermal}>
      <div className={styles.vizHeader}>
        <span className={styles.vizKicker}>Thermal field / documented values</span>
        <h3 className={styles.vizTitle}>Si-C versus graphite</h3>
        <p className={styles.vizNote}>
          NTGK + explicit finite differences, 1D transverse conduction through an 8 mm pouch cell slab.
        </p>
      </div>

      <div className={styles.controls}>
        <div className={styles.controlGroup}>
          <span className={styles.controlLabel} id="thermal-material-label">
            Material
          </span>
          <div className={styles.segmented} role="group" aria-labelledby="thermal-material-label">
            {materialOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`${styles.segment} ${material === option.id ? styles.segmentActive : ""}`}
                aria-pressed={material === option.id}
                onClick={() => setMaterial(option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.controlGroup}>
          <span className={styles.controlLabel} id="thermal-metric-label">
            Documented metric
          </span>
          <div className={styles.segmented} role="group" aria-labelledby="thermal-metric-label">
            {documentedThermalDatasets.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`${styles.segment} ${item.id === dataset.id ? styles.segmentActive : ""}`}
                aria-pressed={item.id === dataset.id}
                onClick={() => setDatasetId(item.id)}
              >
                {item.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      <ThermalChart dataset={dataset} labels={labels} />

      <div className={styles.engineFooter}>
        <section className={styles.infoPanel} aria-label="Conditions and assumptions">
          <span className={styles.badge}>Conditions / assumptions</span>
          <ul className={styles.conditionList}>
            {thermalConditions.map((condition) => (
              <li key={condition}>{condition}</li>
            ))}
          </ul>
          <p className={styles.vizNote}>
            Cooling: {coolingScenarios.map((scenario) => `${scenario.label} — ${scenario.value}`).join("; ")}.
            Throttle threshold 45 °C.
          </p>
        </section>
        <section className={styles.infoPanel} aria-label="Repository-documented example output">
          <span className={styles.badge}>Repository-documented example output — not experimental data</span>
          <pre className={styles.console}>{consoleLines.join("\n")}</pre>
          <p className={styles.vizNote}>
            Source: repository README console example. Values are illustrative model output, not measurements.
          </p>
        </section>
      </div>

      <section aria-label="Datasets not supplied">
        <p className={styles.controlLabel}>Not plotted — no supplied dataset</p>
        <div className={styles.engineFooter}>
          {unavailableThermalSeries.slice(0, 2).map((item) => (
            <DataUnavailable
              key={item.id}
              title={item.title}
              reason={item.reason}
              source="Repository README documents the setup, not the series."
            />
          ))}
        </div>
        <div className={styles.vizNote}>
          <p>{unavailableThermalSeries[2].title}: {unavailableThermalSeries[2].reason}</p>
        </div>
      </section>
    </div>
  );
}
