"use client";

import { useMemo, useState } from "react";
import { evidenceEdges, evidenceNodes } from "@/data/parallm";
import styles from "./research.module.css";

/**
 * Selectable evidence workflow. Selecting a node highlights the connected
 * path and reveals only the detail that the documented sources actually
 * support; missing fields are marked unavailable rather than filled in.
 */
export function EvidenceNetwork() {
  const [selectedId, setSelectedId] = useState(evidenceNodes[0].id);
  const selected = evidenceNodes.find((node) => node.id === selectedId) ?? evidenceNodes[0];

  const related = useMemo(() => {
    const nodes = new Set<string>([selectedId]);
    const edges = evidenceEdges.filter(
      (edge) => edge.source === selectedId || edge.target === selectedId,
    );
    edges.forEach((edge) => {
      nodes.add(edge.source);
      nodes.add(edge.target);
    });
    return { nodes, edges };
  }, [selectedId]);

  const edgeBetween = (from: string, to: string) =>
    evidenceEdges.find((edge) => edge.source === from && edge.target === to);

  return (
    <div className={styles.network}>
      <div className={styles.vizHeader}>
        <span className={styles.vizKicker}>Evidence network / workflow</span>
        <h3 className={styles.vizTitle}>ParaLLM-PyBaMM: documented evidence path</h3>
        <p className={styles.vizNote}>
          Select a stage to inspect its supported detail. The LLM interprets evidence and orchestrates the
          workflow; numeric decisions are deterministic.
        </p>
      </div>

      <div className={styles.networkFlow} role="group" aria-label="Evidence workflow stages">
        {evidenceNodes.map((node, index) => {
          const isActive = node.id === selectedId;
          const isRelated = related.nodes.has(node.id);
          return (
            <button
              key={node.id}
              type="button"
              id={`evidence-node-${node.id}`}
              className={`${styles.node} ${isActive ? styles.nodeActive : ""} ${isRelated && !isActive ? styles.nodeRelated : ""}`}
              aria-pressed={isActive}
              onClick={() => setSelectedId(node.id)}
            >
              <span className={styles.nodeIndex}>{String(index + 1).padStart(2, "0")}</span>
              <span className={styles.nodeLabel}>{node.label}</span>
            </button>
          );
        })}
      </div>

      <div className={styles.networkPath} role="group" aria-label="Highlighted path">
        {evidenceNodes.map((node, index) => {
          const edge = index < evidenceNodes.length - 1 ? edgeBetween(node.id, evidenceNodes[index + 1].id) : undefined;
          const edgeActive = Boolean(edge && related.edges.some((item) => item === edge));
          return (
            <span key={node.id} className={styles.networkPathItem}>
              <span className={edgeActive ? styles.edgeActive : styles.edge}>{node.label}</span>
              {edge ? (
                <span className={edgeActive ? styles.edgeActive : styles.edge} aria-hidden="true">
                  {" → "}
                </span>
              ) : null}
            </span>
          );
        })}
      </div>

      <section className={styles.infoPanel} aria-live="polite" aria-labelledby="evidence-detail-title">
        <span className={styles.badge}>{selected.stage}</span>
        <h4 id="evidence-detail-title">{selected.label}</h4>
        <p>{selected.detail}</p>
        <dl className={styles.fieldList}>
          {selected.fields.map((field) => (
            <div className={styles.fieldRow} key={field.label}>
              <dt className={styles.fieldLabel}>{field.label}</dt>
              <dd className={styles.fieldValue}>
                {field.value}
                {field.status === "unavailable" ? (
                  <span className={styles.unavailableTag}>Unavailable</span>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
        {selected.caveat ? <p className={styles.caveat}>{selected.caveat}</p> : null}
      </section>
    </div>
  );
}
