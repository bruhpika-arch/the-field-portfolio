"use client";

import { useState } from "react";
import {
  chunkDiscrepancy,
  engineQueryPlaceholder,
  engineStages,
  engineStatus,
  quantizations,
} from "@/data/cheme";
import { DataUnavailable } from "./DataUnavailable";
import styles from "./research.module.css";

/** Selectable architecture stages; detail is limited to README / CV evidence. */
export function KnowledgeEngine() {
  const [selectedId, setSelectedId] = useState(engineStages[0].id);
  const selected = engineStages.find((stage) => stage.id === selectedId) ?? engineStages[0];

  return (
    <div className={styles.viz}>
      <div className={styles.vizHeader}>
        <span className={styles.vizKicker}>Knowledge engine / architecture</span>
        <h3 className={styles.vizTitle}>ChemE-LLM pipeline</h3>
        <p className={styles.vizNote}>
          Documented status: {engineStatus}. DWSIM and MATLAB are the current simulation environments.
        </p>
      </div>

      <div className={styles.engine}>
        <ul className={styles.stageList} role="group" aria-label="Architecture stages">
          {engineStages.map((stage) => (
            <li key={stage.id}>
              <button
                type="button"
                className={`${styles.stageButton} ${stage.id === selected.id ? styles.stageButtonActive : ""}`}
                aria-pressed={stage.id === selected.id}
                onClick={() => setSelectedId(stage.id)}
              >
                <span className={styles.stageButtonLabel}>{stage.label}</span>
                <span className={styles.stageButtonHint}>
                  {stage.technologies?.slice(0, 2).join(" / ") ?? "stage"}
                </span>
              </button>
            </li>
          ))}
        </ul>

        <section className={styles.stageDetail} aria-live="polite" aria-labelledby="engine-detail-title">
          <span className={styles.badge}>Implementation detail</span>
          <h4 id="engine-detail-title">{selected.label}</h4>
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
          {selected.evidence ? (
            <p className={styles.vizNote}>Evidence: {selected.evidence}</p>
          ) : null}
          {selected.caveat ? <p className={styles.caveat}>{selected.caveat}</p> : null}
        </section>
      </div>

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
