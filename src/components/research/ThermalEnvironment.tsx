"use client";

import { useEffect, useState, type CSSProperties } from "react";
import {
  coolingScenarios,
  documentedThermalDatasets,
  materials,
  thermalConditions,
  thermalGeometryAnnotations,
  unavailableThermalSeries,
} from "@/data/thermal";
import { DataUnavailable } from "./DataUnavailable";
import { LiquidAnnotations } from "./LiquidAnnotations";
import { ThermalChart } from "./ThermalChart";
import {
  emitStationMetric,
  useEnergySignal,
  useStationPresence,
} from "./instrumentMotion";
import styles from "./research.module.css";

export type MaterialSelection = "si-c" | "graphite" | "comparison";

const SLUG = "battery-thermal" as const;

const materialOptions: { id: MaterialSelection; label: string }[] = [
  { id: "si-c", label: "Si-C" },
  { id: "graphite", label: "Graphite" },
  { id: "comparison", label: "Comparison" },
];

/**
 * THERMAL FIELD — a pouch-cell cross-section with documented annotations.
 *
 * Geometry, strata thicknesses and node marks are illustrative. Only
 * documented material properties and documented example console output are
 * plotted; everything else renders an explicit unavailable state. No
 * isotherm contour is drawn: no spatial temperature field was supplied, so
 * none is manufactured from bar ratios or any other derived spacing.
 */
export interface ThermalEnvironmentProps {
  onStageChange?: (label: string) => void;
  /** FX-06 DOM mirror of the exploded cross-section. */
  exploded?: boolean;
  /** Controlled material selection (single-owner mode: /lab bench). */
  material?: MaterialSelection;
  onMaterialChange?: (material: MaterialSelection) => void;
  /** Controlled documented-dataset selection (single-owner mode: /lab bench). */
  datasetId?: string;
  onDatasetIdChange?: (datasetId: string) => void;
}

export function ThermalEnvironment({
  onStageChange,
  exploded = false,
  material: controlledMaterial,
  onMaterialChange,
  datasetId: controlledDatasetId,
  onDatasetIdChange,
}: ThermalEnvironmentProps) {
  const [internalMaterial, setInternalMaterial] = useState<MaterialSelection>("comparison");
  const material = controlledMaterial ?? internalMaterial;
  const setMaterial = (next: MaterialSelection) => {
    setInternalMaterial(next);
    onMaterialChange?.(next);
  };
  const [internalDatasetId, setInternalDatasetId] = useState(documentedThermalDatasets[0].id);
  const datasetId = controlledDatasetId ?? internalDatasetId;
  const setDatasetId = (next: string) => {
    setInternalDatasetId(next);
    onDatasetIdChange?.(next);
  };
  const dataset =
    documentedThermalDatasets.find((item) => item.id === datasetId) ?? documentedThermalDatasets[0];
  const labels =
    material === "comparison" ? undefined : materials.filter((m) => m.id === material).map((m) => m.label);
  const energyRef = useEnergySignal<HTMLDivElement>();

  useStationPresence(SLUG);

  useEffect(() => {
    onStageChange?.(dataset.title);
    emitStationMetric(SLUG, dataset.id, dataset.title);
  }, [onStageChange, dataset.id, dataset.title]);

  const consoleLines = materials
    .filter((item) => item.documentedThrottle)
    .map((item) => {
      const throttle = item.documentedThrottle;
      return `${item.label.padEnd(10)} ${throttle?.convection}  ${throttle?.state} at t = ${throttle?.onsetSeconds} s, T_core = ${throttle?.coreTemperatureC} °C`;
    });

  const calloutActive = (id: "si-c" | "graphite") =>
    material === "comparison" || material === id;

  return (
    <div className={styles.viz} ref={energyRef}>
      <div className={styles.vizHeader}>
        <span className={styles.vizKicker}>03 / Thermal field — cross-section</span>
        <p className={styles.vizTitle}>Si-C versus graphite</p>
        <p className={styles.vizNote}>
          NTGK + explicit finite differences, 1D transverse conduction through an{" "}
          {thermalGeometryAnnotations.slab}.
        </p>
      </div>

      <div className={styles.thermalDiagram}>
        <svg
          className={styles.diagramSvg}
          viewBox="0 0 760 300"
          role="img"
          aria-label={`Illustrative pouch-cell cross-section with layered material strata and a vertical column of 20 node marks across the ${thermalGeometryAnnotations.slab} thickness (19 intervals, ${thermalGeometryAnnotations.spacing}). Documented annotations: ${thermalGeometryAnnotations.nodes}, ${thermalGeometryAnnotations.spacing}, ${thermalGeometryAnnotations.threshold}. No spatial temperature field is shown and no isotherm contour is drawn.`}
        >
          {/* The cross-section stays fixed at rest; FX-06 separates only the
              illustrative strata. No temperature field is ever drawn. */}
          <g
            className={styles.cellGroup}
            data-exploded={exploded ? "true" : "false"}
            transform="rotate(-6 380 152)"
          >
            <rect className={styles.cellCasing} x={96} y={104} width={568} height={104} rx={2} />

            {/* Illustrative parallel plates only — no layer type is asserted. */}
            {Array.from({ length: 8 }, (_, index) => (
              <rect
                key={index}
                className={`${styles.cellStratum} ${index % 2 === 0 ? styles.cellStratumFrost : styles.cellStratumAlloy}`}
                style={{ "--layer-index": index } as CSSProperties}
                x={104}
                y={112 + index * 11}
                width={552}
                height={4}
              />
            ))}

            {/* Vertical node column across the slab thickness: 20 nodes give
                19 intervals. The dz bracket spans the first interval and is
                labelled with the documented spacing. */}
            <g aria-hidden="true">
              <line className={styles.cellAxis} x1={148} y1={104} x2={148} y2={208} />
              {Array.from({ length: 20 }, (_, index) => {
                const y = 104 + index * (104 / 19);
                return (
                  <line key={index} className={styles.nodeTick} x1={140} y1={y} x2={156} y2={y} />
                );
              })}
              <line className={styles.dimension} x1={172} y1={104} x2={172} y2={104 + 104 / 19} />
              <line className={styles.dimension} x1={166} y1={104} x2={178} y2={104} />
              <line className={styles.dimension} x1={166} y1={104 + 104 / 19} x2={178} y2={104 + 104 / 19} />
              <text className={styles.svgAnnotation} x={188} y={160}>
                {thermalGeometryAnnotations.spacing}
              </text>
            </g>

            {/* Documented dimension and cooling boundaries. */}
            <line className={styles.dimension} x1={676} y1={104} x2={676} y2={208} />
            <line className={styles.dimension} x1={670} y1={104} x2={682} y2={104} />
            <line className={styles.dimension} x1={670} y1={208} x2={682} y2={208} />
            <text className={styles.svgMeasurement} x={676} y={230} textAnchor="middle">
              {thermalGeometryAnnotations.slab}
            </text>

            {[210, 380, 550].map((x) => (
              <g key={x} className={styles.convectionArrow} aria-hidden="true">
                <line x1={x} y1={98} x2={x} y2={78} />
                <path d={`M ${x - 4} 84 L ${x} 76 L ${x + 4} 84`} />
                <line x1={x} y1={214} x2={x} y2={234} />
                <path d={`M ${x - 4} 228 L ${x} 236 L ${x + 4} 228`} />
              </g>
            ))}
            <text className={styles.svgAnnotation} x={32} y={58}>
              {thermalGeometryAnnotations.convectionNatural} · natural
            </text>
            <text className={styles.svgAnnotation} x={215} y={58}>
              {thermalGeometryAnnotations.convectionMixed} · mixed
            </text>
            <text className={styles.svgAnnotation} x={430} y={58}>
              {thermalGeometryAnnotations.convectionForced} · forced
            </text>

            {/* Throttle warning — Interference is used only here. */}
            <g className={styles.throttleMarker} aria-hidden="true">
              <rect x={370} y={146} width={20} height={20} />
              <line x1={380} y1={166} x2={380} y2={218} />
              <text x={392} y={224}>
                {thermalGeometryAnnotations.threshold}
              </text>
            </g>
          </g>

          {/* Material callouts, every value derived from materials[]; only
              the selected documented value is Frost. */}
          {materials.map((materialItem, index) => (
            <g
              key={materialItem.id}
              className={`${styles.callout} ${calloutActive(materialItem.id) ? styles.calloutActive : ""}`}
            >
              <text x={index === 0 ? 26 : 430} y={252}>
                {materialItem.label}
              </text>
              <text className={styles.calloutValue} x={index === 0 ? 26 : 430} y={266}>
                {`${materialItem.diffusivity}${materialItem.diffusivityUnit} · ${materialItem.specificHeat} ${materialItem.specificHeatUnit} · ${materialItem.conductivity} ${materialItem.conductivityUnit}`}
              </text>
            </g>
          ))}
          <text className={styles.svgAnnotation} x={26} y={290}>
            {thermalGeometryAnnotations.nodes} · {thermalGeometryAnnotations.spacing}
          </text>
          <path className={styles.energyGuide} d="M 470 290 H 738" aria-hidden="true" />
        </svg>
      </div>

      <p className={styles.illustrativeNote}>{thermalGeometryAnnotations.illustrativeNote}</p>

      {/* FX-01: documented setup annotations only. No temperature field and
          no forced-cooling onset are asserted. */}
      <LiquidAnnotations
        label="Cross-section annotations (documented)"
        items={[
          { id: "slab", label: "Cell domain", value: thermalGeometryAnnotations.slab },
          {
            id: "grid",
            label: "Nodal grid",
            value: `${thermalGeometryAnnotations.nodes} · ${thermalGeometryAnnotations.spacing}`,
          },
          { id: "scheme", label: "Numerical scheme", value: thermalGeometryAnnotations.fourier },
          ...coolingScenarios.map((scenario) => ({
            id: scenario.id,
            label: scenario.label,
            value: `${scenario.value} — ${scenario.note}`,
          })),
        ]}
      />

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
            Cooling: {coolingScenarios.map((scenario) => `${scenario.label} — ${scenario.value}`).join("; ")}.{" "}
            {thermalGeometryAnnotations.threshold}.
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
        <div className={styles.unavailableGrid}>
          {unavailableThermalSeries.map((item) => (
            <DataUnavailable
              key={item.id}
              title={item.title}
              reason={item.reason}
              source="Repository README documents the setup, not the series."
              compact
            />
          ))}
        </div>
      </section>
    </div>
  );
}
