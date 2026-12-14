"use client";

import { useState } from "react";
import { ThermalChart } from "@/components/research/ThermalChart";
import type { MaterialSelection } from "@/components/research/ThermalEnvironment";
import { documentedThermalDatasets, materials } from "@/data/thermal";
import styles from "./lab.module.css";

export interface LabDatasetsProps {
  /** Controlled dataset selection (single-owner mode: /lab bench). */
  datasetId?: string;
  onDatasetIdChange?: (datasetId: string) => void;
  /** Controlled material filter shared with the specimen bench. */
  material?: MaterialSelection;
}

/**
 * Documented thermal datasets, one chart at a time. Every plotted value
 * comes from `documentedThermalDatasets` (repository README provenance);
 * the chart always renders its data table as the text alternative.
 *
 * In single-owner mode the dataset (and material filter) come from props,
 * so this chart cannot diverge from the specimen-bench chart above it.
 * Rendered without props it manages its own dataset selection as before.
 */
export function LabDatasets({ datasetId: controlledDatasetId, onDatasetIdChange, material }: LabDatasetsProps) {
  const [internalDatasetId, setInternalDatasetId] = useState(documentedThermalDatasets[0].id);
  const datasetId = controlledDatasetId ?? internalDatasetId;
  const setDatasetId = (next: string) => {
    setInternalDatasetId(next);
    onDatasetIdChange?.(next);
  };
  const dataset =
    documentedThermalDatasets.find((item) => item.id === datasetId) ??
    documentedThermalDatasets[0];
  const labels =
    material && material !== "comparison"
      ? materials.filter((item) => item.id === material).map((item) => item.label)
      : undefined;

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
        {material && material !== "comparison"
          ? ` Material filter shared with the specimen bench: ${materials.find((item) => item.id === material)?.label ?? material}.`
          : ""}
      </p>
      <ThermalChart dataset={dataset} labels={labels} height={230} />
    </div>
  );
}
