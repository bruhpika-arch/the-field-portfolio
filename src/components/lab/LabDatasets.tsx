"use client";

import { useState } from "react";
import { ThermalChart } from "@/components/research/ThermalChart";
import { documentedThermalDatasets } from "@/data/thermal";
import styles from "./lab.module.css";

/**
 * Documented thermal datasets, one chart at a time. Every plotted value
 * comes from `documentedThermalDatasets` (repository README provenance);
 * the chart always renders its data table as the text alternative.
 */
export function LabDatasets() {
  const [datasetId, setDatasetId] = useState(documentedThermalDatasets[0].id);
  const dataset =
    documentedThermalDatasets.find((item) => item.id === datasetId) ??
    documentedThermalDatasets[0];

  return (
    <div>
      <div className={styles.datasetTabs} role="group" aria-label="Documented dataset">
        {documentedThermalDatasets.map((item) => (
          <button
            key={item.id}
            type="button"
            className={styles.datasetTab}
            aria-pressed={item.id === dataset.id}
            onClick={() => setDatasetId(item.id)}
          >
            {item.title}
          </button>
        ))}
      </div>
      <p className={styles.datasetNote} role="status">
        {dataset.title} ({dataset.unit}) — {dataset.provenance}
        {dataset.note ? `. ${dataset.note}` : ""}
      </p>
      <ThermalChart dataset={dataset} height={230} />
    </div>
  );
}
