"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import {
  chunkDiscrepancy,
  engineQueryPlaceholder,
  engineStages,
  engineStatus,
  quantizations,
} from "@/data/cheme";
import { DataUnavailable } from "./DataUnavailable";
import styles from "./research.module.css";

/**
 * KNOWLEDGE ENGINE — a layered architecture instrument.
 *
 * Strata, the faceted core and retrieval paths are illustrative geometry.
 * Layer roles, technologies and caveats come from src/data/cheme.ts. This is
 * a static presentation: there is no live inference and no invented query.
 */
export interface KnowledgeEngineProps {
  onStageChange?: (label: string) => void;
}

const coreX = 616;
const coreY = 176;
const queryX = 58;
const queryY = 286;

function stratumY(index: number) {
  return 32 + index * 54;
}

export function KnowledgeEngine({ onStageChange }: KnowledgeEngineProps) {
  const [selectedId, setSelectedId] = useState(engineStages[0].id);
  const selected = engineStages.find((stage) => stage.id === selectedId) ?? engineStages[0];
  const selectedIndex = engineStages.findIndex((stage) => stage.id === selectedId);

  useEffect(() => {
    onStageChange?.(selected.label);
  }, [onStageChange, selected.label]);

  const select = (id: string) => setSelectedId(id);

  const onSlabKeyDown = (event: KeyboardEvent<SVGGElement>, id: string) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      select(id);
    }
  };

  return (
    <div className={styles.viz}>
      <div className={styles.vizHeader}>
        <span className={styles.vizKicker}>02 / Knowledge engine — architecture stack</span>
        <p className={styles.vizTitle}>ChemE-LLM pipeline</p>
        <p className={styles.vizNote}>
          Documented status: {engineStatus}. Current simulation environments: DWSIM and MATLAB.
          Static presentation — no live inference.
        </p>
      </div>

      <div className={styles.engineDiagram}>
        <svg
          className={styles.diagramSvg}
          viewBox="0 0 760 300"
          role="img"
          aria-label="Schematic layered architecture: four separated strata, a faceted model core and retrieval paths branching from a query node. The selected layer's path is highlighted."
        >
          {/* Retrieval pathways. Alloy by default; only the selected path is Glacier. */}
          {engineStages.map((stage, index) => {
            const y = stratumY(index);
            const active = stage.id === selectedId;
            return (
              <polyline
                key={`path-${stage.id}`}
                className={`${styles.retrievalPath} ${active ? styles.retrievalPathActive : ""}`}
                points={`${queryX},${queryY} ${queryX + 36},${y + 26} ${430 + index * 28},${y + 26} ${coreX - 34},${coreY}`}
                aria-hidden="true"
              />
            );
          })}

          {/* Four separated horizontal strata, tonal steps only. */}
          {engineStages.map((stage, index) => {
            const y = stratumY(index);
            const active = stage.id === selectedId;
            return (
              <g
                key={stage.id}
                className={`${styles.stratum} ${styles[`stratumTone${index + 1}` as keyof typeof styles]} ${active ? styles.stratumActive : ""}`}
                role="button"
                tabIndex={0}
                aria-pressed={active}
                aria-label={`${stage.label}. Select to read the documented role and technologies.`}
                onClick={() => select(stage.id)}
                onKeyDown={(event) => onSlabKeyDown(event, stage.id)}
              >
                <path
                  d={`M 82 ${y} L 606 ${y - 20} L 650 ${y + 10} L 126 ${y + 30} Z`}
                />
                <text x={132} y={y + 12}>
                  {stage.label.replace(/^\d+ \/ /, "")}
                </text>
              </g>
            );
          })}

          {/* Faceted model core — no sphere, no glow. */}
          <g className={styles.core} aria-hidden="true">
            <path d={`M ${coreX} ${coreY - 36} L ${coreX + 32} ${coreY - 18} L ${coreX + 32} ${coreY + 18} L ${coreX} ${coreY + 36} L ${coreX - 32} ${coreY + 18} L ${coreX - 32} ${coreY - 18} Z`} />
            <path className={styles.coreFacetA} d={`M ${coreX} ${coreY - 36} L ${coreX + 32} ${coreY - 18} L ${coreX} ${coreY} Z`} />
            <path className={styles.coreFacetB} d={`M ${coreX} ${coreY} L ${coreX + 32} ${coreY + 18} L ${coreX} ${coreY + 36} Z`} />
            <path className={styles.coreFacetC} d={`M ${coreX} ${coreY - 36} L ${coreX - 32} ${coreY - 18} L ${coreX} ${coreY} Z`} />
          </g>

          <g className={styles.queryNode} aria-hidden="true">
            <circle cx={queryX} cy={queryY} r={9} />
            <text x={queryX + 16} y={queryY + 3}>
              QUERY PATH · SCHEMATIC
            </text>
          </g>
        </svg>
      </div>

      <p className={styles.illustrativeNote}>
        Schematic geometry: strata, facets and paths are illustrative. No query transcript was supplied
        and this site does not connect to a live LLM.
      </p>

      <div className={styles.layerList} role="group" aria-label="Architecture layers">
        {engineStages.map((stage, index) => (
          <button
            key={stage.id}
            type="button"
            className={`${styles.stageButton} ${stage.id === selectedId ? styles.stageButtonActive : ""}`}
            aria-pressed={stage.id === selectedId}
            onClick={() => select(stage.id)}
          >
            <span className={styles.monoIndex}>{String(index + 1).padStart(2, "0")}</span>
            <span>{stage.label.replace(/^\d+ \/ /, "")}</span>
          </button>
        ))}
      </div>

      <section className={styles.engineDetail} aria-live="polite" aria-labelledby="engine-detail-title">
        <span className={styles.badge}>Implementation detail / layer {selectedIndex + 1}</span>
        <p id="engine-detail-title" className={styles.detailTitle}>
          {selected.label}
        </p>
        <p>{selected.purpose}</p>
        {selected.implementation ? <p>{selected.implementation}</p> : null}
        {selected.technologies ? (
          <ul className={styles.tagList} aria-label="Technologies">
            {selected.technologies.map((technology) => (
              <li className={styles.tag} key={technology}>
                {technology}
              </li>
            ))}
          </ul>
        ) : null}
        {selected.evidence ? <p className={styles.vizNote}>Evidence: {selected.evidence}</p> : null}
        {selected.caveat ? <p className={styles.caveat}>{selected.caveat}</p> : null}
      </section>

      <div className={styles.engineFooter}>
        <table className={styles.dataTable}>
          <caption>Published GGUF quantizations</caption>
          <thead>
            <tr>
              <th scope="col">Build</th>
              <th scope="col">Size</th>
            </tr>
          </thead>
          <tbody>
            {quantizations.map((quantization) => (
              <tr key={quantization.label}>
                <th scope="row">{quantization.label}</th>
                <td>{quantization.size}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <section className={styles.infoPanel} aria-label="Chunk count discrepancy">
          <span className={styles.badge}>Source discrepancy</span>
          <p>
            Published figure: {chunkDiscrepancy.published}. Elsewhere the README states{" "}
            {chunkDiscrepancy.otherReadmeFigure}.
          </p>
          <p className={styles.caveat}>{chunkDiscrepancy.note}</p>
        </section>
      </div>

      <DataUnavailable title="Recorded query example" reason={engineQueryPlaceholder.note} compact />
    </div>
  );
}
