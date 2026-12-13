"use client";

import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import {
  evidenceEdges,
  evidenceNodes,
  parallmStatus,
  type EvidenceNode,
} from "@/data/parallm";
import {
  emitStationStage,
  useEnergySignal,
  useStationPresence,
} from "./instrumentMotion";
import { LiquidAnnotations } from "./LiquidAnnotations";
import styles from "./research.module.css";

/**
 * EVIDENCE TRACE — a provenance instrument.
 *
 * The planes, routed polylines and machined discs are illustrative geometry;
 * every label, field and caveat comes from src/data/parallm.ts. Selecting a
 * stage highlights only the documented edges touching it and reveals the
 * supported detail, including explicit "Unavailable" fields. Reveal motion is
 * CSS on SVG refs: no React state changes per frame.
 */
export interface EvidenceNetworkProps {
  onStageChange?: (label: string) => void;
}

const SLUG = "parallm-pybamm" as const;

const nodeX = (index: number) => 96 + index * 142;
const nodeY = 234;

function edgePoints(from: string, to: string): string {
  const fromIndex = evidenceNodes.findIndex((node) => node.id === from);
  const toIndex = evidenceNodes.findIndex((node) => node.id === to);
  const x1 = nodeX(fromIndex);
  const x2 = nodeX(toIndex);
  return toIndex > fromIndex
    ? `${x1},${nodeY - 8} ${x1},${nodeY - 30} ${x2},${nodeY - 30} ${x2},${nodeY - 8}`
    : `${x1},${nodeY + 8} ${x1},${nodeY + 36} ${x2},${nodeY + 36} ${x2},${nodeY + 8}`;
}

export function EvidenceNetwork({ onStageChange }: EvidenceNetworkProps) {
  const [selectedId, setSelectedId] = useState(evidenceNodes[0].id);
  const selected = evidenceNodes.find((node) => node.id === selectedId) ?? evidenceNodes[0];
  const selectedIndex = evidenceNodes.findIndex((node) => node.id === selectedId);
  const documentIndex = selectedIndex % evidenceNodes.length;
  const energyRef = useEnergySignal<HTMLDivElement>();

  useStationPresence(SLUG);

  useEffect(() => {
    onStageChange?.(selected.stage);
    emitStationStage(SLUG, selected.id, selected.stage);
  }, [onStageChange, selected.id, selected.stage]);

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

  const select = (node: EvidenceNode) => setSelectedId(node.id);

  const onNodeKeyDown = (event: KeyboardEvent<SVGGElement>, node: EvidenceNode) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      select(node);
    }
  };

  return (
    <div className={styles.viz} ref={energyRef}>
      <div className={styles.vizHeader}>
        <span className={styles.vizKicker}>01 / Evidence trace — provenance graph</span>
        <p className={styles.vizTitle}>Documented evidence path</p>
        <p className={styles.vizNote}>
          {parallmStatus.llmRole}. {parallmStatus.numericPaths}. {parallmStatus.release};{" "}
          {parallmStatus.inProgress}.
        </p>
      </div>

      <div className={styles.evidenceDiagram}>
        <svg
          className={styles.diagramSvg}
          viewBox="0 0 760 292"
          // role="group", not "img": the SVG contains focusable stage
          // buttons; role="img" would flatten them out of the a11y tree.
          role="group"
          aria-label="Schematic provenance graph: five fanned source-document planes feed five workflow stages through routed evidence paths. The selected path is highlighted."
        >
          <defs>
            <marker id="evidence-arrow-alloy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path className={styles.arrowAlloy} d="M 0 1 L 9 5 L 0 9 z" />
            </marker>
            <marker id="evidence-arrow-frost" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path className={styles.arrowFrost} d="M 0 1 L 9 5 L 0 9 z" />
            </marker>
            <marker id="evidence-arrow-glacier" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path className={styles.arrowGlacier} d="M 0 1 L 9 5 L 0 9 z" />
            </marker>
          </defs>

          {/* Five abstract source-document planes: ruled lines, no fake glyphs.
              CSS separates them in depth (offset) and yaw (±1.5°) on entry. */}
          {evidenceNodes.map((node, index) => {
            const x = 46 + index * 142;
            const y = 34 + (index % 2) * 6;
            const isDocument = index === documentIndex;
            const planeStyle = {
              "--i": index,
              "--plane-x": isDocument ? "-5px" : "0px",
              "--plane-y": isDocument ? "-6px" : "0px",
              "--plane-rot": index % 2 === 0 ? "-1.5deg" : "1.5deg",
              "--plane-collapse": index < 2 ? "9px" : "-9px",
            } as CSSProperties;
            return (
              <g
                key={`plane-${node.id}`}
                className={`${styles.plane} ${isDocument ? styles.planeActive : ""}`}
                style={planeStyle}
                aria-hidden="true"
              >
                <path
                  d={`M ${x} ${y} L ${x + 104} ${y - 12} L ${x + 104} ${y + 110} L ${x} ${y + 122} Z`}
                />
                {[0, 1, 2, 3, 4].map((line) => (
                  <line
                    key={line}
                    x1={x + 13}
                    y1={y + 18 + line * 18}
                    x2={x + 91}
                    y2={y + 8 + line * 18}
                  />
                ))}
              </g>
            );
          })}

          {/* Documented edges: upper route forward, lower route feedback.
              Re-keyed with the selection so the paths reveal progressively
              (120 ms stagger: literature → extraction → representation →
              validation → integration) instead of redrawing instantly. */}
          {evidenceEdges.map((edge) => {
            const active = related.edges.includes(edge);
            const touches = edge.source === selectedId || edge.target === selectedId;
            const marker = active
              ? "evidence-arrow-glacier"
              : touches
                ? "evidence-arrow-frost"
                : "evidence-arrow-alloy";
            const stageIndex = evidenceNodes.findIndex((node) => node.id === edge.source);
            return (
              <polyline
                key={`${selectedId}-${edge.source}-${edge.target}`}
                className={`${styles.edgePath} ${active ? styles.edgePathActive : touches ? styles.edgePathRelated : ""}`}
                points={edgePoints(edge.source, edge.target)}
                pathLength={1}
                style={{ "--i": stageIndex } as CSSProperties}
                markerEnd={`url(#${marker})`}
                aria-hidden="true"
              />
            );
          })}

          {/* A hairline energy trace: opacity is driven by the shared motion
              bus at ≤10 Hz. Alloy only; no new focal role. */}
          <path className={styles.energyGuide} d="M 22 262 H 738" aria-hidden="true" />

          {/* Stage discs — also operable from the real button row below. */}
          {evidenceNodes.map((node, index) => {
            const active = node.id === selectedId;
            const relatedNode = related.nodes.has(node.id) && !active;
            return (
              <g
                key={node.id}
                className={`${styles.disc} ${active ? styles.discActive : ""} ${relatedNode ? styles.discRelated : ""}`}
                role="button"
                tabIndex={0}
                aria-pressed={active}
                aria-label={`${String(index + 1).padStart(2, "0")} ${node.label}. Show documented stage detail.`}
                onClick={() => select(node)}
                onKeyDown={(event) => onNodeKeyDown(event, node)}
              >
                <line x1={nodeX(index)} y1={122} x2={nodeX(index)} y2={nodeY - 15} aria-hidden="true" />
                <circle cx={nodeX(index)} cy={nodeY} r={active ? 13 : 10} />
                <circle className={styles.discInner} cx={nodeX(index)} cy={nodeY} r={active ? 4 : 3} />
                <text x={nodeX(index)} y={nodeY + 28} textAnchor="middle">
                  {String(index + 1).padStart(2, "0")}
                </text>
              </g>
            );
          })}

          <text className={styles.warningMark} x={16} y={284}>
            {parallmStatus.validation}
          </text>
        </svg>
      </div>

      <p className={styles.illustrativeNote}>
        Schematic geometry: planes, stems and routed paths are illustrative; stage names, fields and
        caveats are documented. No experimental validation is claimed.
      </p>

      {/* FX-01: each line is a documented stage summary from src/data/parallm.ts,
          already visible at rest. The lens only raises local contrast. */}
      <LiquidAnnotations
        label="Provenance annotations (documented)"
        items={evidenceNodes.map((node) => ({
          id: node.id,
          label: node.stage,
          value: node.summary,
        }))}
      />

      <div className={styles.stageButtonRow} role="group" aria-label="Documented workflow stages">
        {evidenceNodes.map((node, index) => (
          <button
            key={node.id}
            type="button"
            className={`${styles.stageButton} ${node.id === selectedId ? styles.stageButtonActive : ""}`}
            aria-pressed={node.id === selectedId}
            onClick={() => select(node)}
          >
            <span className={styles.monoIndex}>{String(index + 1).padStart(2, "0")}</span>
            <span>{node.label}</span>
          </button>
        ))}
      </div>

      <section className={styles.evidenceDetail} aria-live="polite" aria-labelledby="evidence-detail-title">
        <div className={styles.detailReveal} key={selectedId}>
          <div className={styles.detailMain}>
            <span className={styles.badge}>{selected.stage}</span>
            <p id="evidence-detail-title" className={styles.detailTitle}>
              {selected.label}
            </p>
            <p>{selected.detail}</p>
            {selected.caveat ? <p className={styles.caveat}>{selected.caveat}</p> : null}
          </div>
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
        </div>
      </section>
    </div>
  );
}
