"use client";

import { useState } from "react";
import { ThermalEnvironment, type MaterialSelection } from "@/components/research/ThermalEnvironment";
import { LabDatasets } from "./LabDatasets";
import { Reveal } from "@/components/ui";
import { useField } from "@/components/field-provider";
import { parallmBenchmark } from "@/data/parallm";
import { documentedThermalDatasets, thermalGeometryAnnotations } from "@/data/thermal";
import styles from "./lab.module.css";

export interface LabSpecimenProps {
  /** Controlled exploded state (single-owner mode: /lab bench). */
  exploded?: boolean;
  onExplodedChange?: (exploded: boolean) => void;
  /** Controlled material selection shared with the datasets bench. */
  material?: MaterialSelection;
  onMaterialChange?: (material: MaterialSelection) => void;
  /** Controlled dataset selection shared with the datasets bench. */
  datasetId?: string;
  onDatasetIdChange?: (datasetId: string) => void;
}

/**
 * THE LAB specimen bench: the production thermal cross-section instrument
 * (`ThermalEnvironment`) with its documented-layers explode control.
 * In REDUCED/OFF the strata settle instantly to the toggled state; the
 * illustrative-geometry caveat and every documented annotation stay in
 * the DOM throughout. No dataset is invented here.
 */
export function LabSpecimen({
  exploded: controlledExploded,
  onExplodedChange,
  material,
  onMaterialChange,
  datasetId,
  onDatasetIdChange,
}: LabSpecimenProps) {
  const [internalExploded, setInternalExploded] = useState(false);
  const exploded = controlledExploded ?? internalExploded;
  const setExploded = (next: boolean) => {
    setInternalExploded(next);
    onExplodedChange?.(next);
  };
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
          onClick={() => setExploded(!exploded)}
        >
          {exploded ? "Reassemble specimen" : "Exploded view"}
        </button>
      </div>
      <ThermalEnvironment
        exploded={exploded}
        material={material}
        onMaterialChange={onMaterialChange}
        datasetId={datasetId}
        onDatasetIdChange={onDatasetIdChange}
      />
    </div>
  );
}

/**
 * THE LAB single state owner for Bench 01 + Bench 02.
 *
 * Material, dataset and exploded state live here — one wrapper — and flow
 * into the specimen instrument and the datasets chart as controlled props,
 * so the two charts can never diverge (the pre-audit defect: two
 * unsynchronised dataset/material selections on one page). Every control
 * keeps its ≥44px target and aria-pressed pattern.
 */
export function LabBench() {
  const [material, setMaterial] = useState<MaterialSelection>("comparison");
  const [datasetId, setDatasetId] = useState(documentedThermalDatasets[0].id);
  const [exploded, setExploded] = useState(false);

  return (
    <>
      <section aria-labelledby="lab-specimen-title">
        <Reveal as="div" className={styles.sectionHead}>
          <span className={styles.sectionIndex}>BENCH 01</span>
          <h2 id="lab-specimen-title">Specimen — thermal cross-section</h2>
        </Reveal>
        <p className={styles.benchNote}>
          {thermalGeometryAnnotations.illustrativeNote} Documented annotations:{" "}
          {thermalGeometryAnnotations.slab} · {thermalGeometryAnnotations.nodes} ·{" "}
          {thermalGeometryAnnotations.spacing} · {thermalGeometryAnnotations.fourier} ·{" "}
          {thermalGeometryAnnotations.threshold}.
        </p>
        <LabSpecimen
          exploded={exploded}
          onExplodedChange={setExploded}
          material={material}
          onMaterialChange={setMaterial}
          datasetId={datasetId}
          onDatasetIdChange={setDatasetId}
        />
      </section>

      <section aria-labelledby="lab-data-title">
        <Reveal as="div" className={styles.sectionHead}>
          <span className={styles.sectionIndex}>BENCH 02</span>
          <h2 id="lab-data-title">Documented datasets</h2>
        </Reveal>
        <LabDatasets datasetId={datasetId} onDatasetIdChange={setDatasetId} material={material} />
        <p className={styles.benchNote}>
          {parallmBenchmark.statement} Source: {parallmBenchmark.source}. {parallmBenchmark.caveat}
        </p>
      </section>
    </>
  );
}
