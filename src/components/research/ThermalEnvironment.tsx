"use client";

import { useEffect, useState, type CSSProperties } from "react";
import {
  contourSpacings,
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

type MaterialSelection = "si-c" | "graphite" | "comparison";

const SLUG = "battery-thermal" as const;

const materialOptions: { id: MaterialSelection; label: string }[] = [
  { id: "si-c", label: "Si-C" },
  { id: "graphite", label: "Graphite" },
  { id: "comparison", label: "Comparison" },
];

/** Schematic isotherm shape. Only the half-width comes from committed data. */
function contourPath(halfWidth: number): string {
  const centre = 380;
  const y = 156;
  const bend = halfWidth * 0.73;
  const rise = 34;
  return `M ${centre - halfWidth} ${y} C ${centre - bend} ${y - rise} ${centre + bend} ${y - rise} ${centre + halfWidth} ${y} C ${centre + bend} ${y + rise} ${centre - bend} ${y + rise} ${centre - halfWidth} ${y} Z`;
}

/**
 * THERMAL FIELD — a pouch-cell cross-section with documented annotations.
 *
 * Geometry, strata thicknesses, node marks and contour lines are illustrative.
 * Only documented material properties and documented example console output are
 * plotted; everything else renders an explicit unavailable state. Contour
 * spacing values are committed in src/data/thermal.ts and derived solely from
 * documented series values — never from an invented temperature field.
 */
export interface ThermalEnvironmentProps {
  onStageChange?: (label: string) => void;
  /** FX-06 DOM mirror of the exploded cross-section. */
  exploded?: boolean;
}

export function ThermalEnvironment({ onStageChange, exploded = false }: ThermalEnvironmentProps) {
  const [material, setMaterial] = useState<MaterialSelection>("comparison");
  const [datasetId, setDatasetId] = useState(documentedThermalDatasets[0].id);
  const dataset =
    documentedThermalDatasets.find((item) => item.id === datasetId) ?? documentedThermalDatasets[0];
  const labels =
    material === "comparison" ? undefined : materials.filter((m) => m.id === material).map((m) => m.label);
  const halfWidths =
    contourSpacings[dataset.id]?.halfWidths ??
    contourSpacings[documentedThermalDatasets[0].id].halfWidths;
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
          NTGK + explicit finite differences, 1D transverse conduction through an 8 mm pouch cell slab.
        </p>
      </div>

      <div className={styles.thermalDiagram}>
        <svg
          className={styles.diagramSvg}
          viewBox="0 0 760 300"
          role="img"
          aria-label={`Illustrative pouch-cell cross-section with layered material strata and 20 node marks. Documented annotations: ${thermalGeometryAnnotations.slab}, ${thermalGeometryAnnotations.nodes}, ${thermalGeometryAnnotations.spacing}, ${thermalGeometryAnnotations.threshold}. No spatial temperature field is shown.`}
        >
          {/* The cross-section stays fixed at rest; FX-06 separates only the
              illustrative strata. No contour value is ever drawn. */}
          <g
            className={styles.cellGroup}
            data-exploded={exploded ? "true" : "false"}
            transform="rotate(-6 380 152)"
          >
            <rect className={styles.cellCasing} x={96} y={104} width={568} height={104} rx={2} />

            {/* Separator / electrode strata: illustrative parallel plates. */}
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

            {/* Nodal centre line: 20 marks, the documented node count. */}
            <line className={styles.cellAxis} x1={104} y1={156} x2={656} y2={156} />
            {Array.from({ length: 20 }, (_, index) => {
              const x = 108 + index * (540 / 19);
              return (
                <line key={index} className={styles.nodeTick} x1={x} y1={150} x2={x} y2={162} />
              );
            })}

            {/* Confined isotherm schematic — no numeric contour values. The
                group is re-keyed on metric/material change so the committed
                spacings propagate outward once (≤900 ms), inner band first. */}
            <g key={`${dataset.id}-${material}`} className={styles.contourGroup}>
              {halfWidths.map((width, index) => (
                <path
                  key={index}
                  className={`${styles.isotherm} ${
                    index === 0
                      ? styles.isothermFrost
                      : index === 1
                        ? styles.isothermAlloy
                        : styles.isothermGraphite
                  }`}
                  d={contourPath(width)}
                  style={{ "--i": index } as CSSProperties}
                />
              ))}
            </g>

            {/* Documented dimension and cooling boundaries. */}
            <line className={styles.dimension} x1={676} y1={104} x2={676} y2={208} />
            <line className={styles.dimension} x1={670} y1={104} x2={682} y2={104} />
            <line className={styles.dimension} x1={670} y1={208} x2={682} y2={208} />
            <text className={styles.svgMeasurement} x={690} y={160}>
              8 mm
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

          {/* Material callouts; only the selected documented value is Frost. */}
          <g className={`${styles.callout} ${calloutActive("si-c") ? styles.calloutActive : ""}`}>
            <text x={26} y={252}>Si-C</text>
            <text className={styles.calloutValue} x={26} y={266}>
              2.38×10⁻⁶ m²/s · 900 · 4.5
            </text>
          </g>
          <g className={`${styles.callout} ${calloutActive("graphite") ? styles.calloutActive : ""}`}>
            <text x={470} y={252}>Graphite</text>
            <text className={styles.calloutValue} x={470} y={266}>
              3.24×10⁻⁶ m²/s · 700 · 5.0
            </text>
          </g>
          <text className={styles.svgAnnotation} x={26} y={290}>
            {thermalGeometryAnnotations.nodes} · {thermalGeometryAnnotations.spacing}
          </text>
          <path className={styles.energyGuide} d="M 470 290 H 738" aria-hidden="true" />
        </svg>
      </div>

      <p className={styles.illustrativeNote}>{thermalGeometryAnnotations.illustrativeNote}</p>

      {/* FX-01: documented setup annotations only. No temperature field, no
          forced-cooling onset and no invented contour value. */}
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
          { id: "natural", label: "Natural convection", value: coolingScenarios[0].value },
          {
            id: "forced",
            label: "Forced airflow / vapour chamber",
            value: coolingScenarios[1].value,
          },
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
