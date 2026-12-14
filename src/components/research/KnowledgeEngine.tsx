"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { animate } from "animejs";
import { useField } from "@/components/field-provider";
import {
  chunkDiscrepancy,
  engineQueryPlaceholder,
  engineStages,
  engineStatus,
  quantizations,
} from "@/data/cheme";
import { DataUnavailable } from "./DataUnavailable";
import { useEffectTimeline, useAnimatedMotion } from "./effectEvents";
import { LiquidAnnotations } from "./LiquidAnnotations";
import {
  emitStationStage,
  useEnergySignal,
  useStationPresence,
} from "./instrumentMotion";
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
  /** FX-03 DOM mirror of the faceted core's committed rest orientation. */
  rotation?: -15 | 0 | 15;
}

const SLUG = "cheme-llm" as const;

const coreX = 616;
const coreY = 176;
const queryX = 58;
const queryY = 318;

function stratumY(index: number) {
  return 30 + index * 46;
}

/** Build-time stages: ingestion → … → offline fine-tuning → indexing. */
const buildTimeStageIds = ["ingestion", "parsing", "synthesis", "finetune", "indexing"] as const;
/** Query-time stages: the retrieval store built by indexing, and presentation. */
const queryTimeStageIds = ["indexing", "presentation"] as const;

function isBuildTimeStage(id: string): boolean {
  return (buildTimeStageIds as readonly string[]).includes(id);
}

function isQueryTimeStage(id: string): boolean {
  return (queryTimeStageIds as readonly string[]).includes(id);
}

function stagePhase(id: string): string {
  if (id === "presentation") return "Query-time";
  if (id === "indexing") return "Build-time indexing · retrieval store searched at query time";
  return "Build-time";
}

/** Query-time route only: query node → retrieval/presentation stratum → core.
 *  Offline fine-tuning and the earlier build stages are never on this path. */
function retrievalPoints(index: number): string {
  const y = stratumY(index);
  const midX = Math.min(430 + index * 20, coreX - 150);
  return `${queryX},${queryY} ${queryX + 36},${y + 22} ${midX},${y + 22} ${coreX - 66},${coreY}`;
}

/** Left point of a stratum — the build-time chain runs down these, outside
 *  the polygons, from one stratum's left point to the next. */
function buildAnchor(index: number): string {
  return `82,${stratumY(index)}`;
}

export function KnowledgeEngine({ onStageChange, rotation = 0 }: KnowledgeEngineProps) {
  const [selectedId, setSelectedId] = useState(engineStages[0].id);
  const selected = engineStages.find((stage) => stage.id === selectedId) ?? engineStages[0];
  const selectedIndex = engineStages.findIndex((stage) => stage.id === selectedId);
  const energyRef = useEnergySignal<HTMLDivElement>();
  const coreRef = useRef<SVGGElement>(null);
  const rotationRef = useRef(0);
  const mountedRef = useRef(false);
  const timeline = useEffectTimeline();
  const [probing, setProbing] = useState(false);
  const [probeStatus, setProbeStatus] = useState("Probe at rest");
  const { state, effectBus } = useField();
  const animated = useAnimatedMotion();
  const motionRef = useRef(state.motion);

  useStationPresence(SLUG);

  useEffect(() => {
    motionRef.current = state.motion;
  }, [state.motion]);

  useEffect(() => {
    onStageChange?.(selected.label);
    emitStationStage(SLUG, selected.id, selected.label);
  }, [onStageChange, selected.id, selected.label]);

  /** One discrete 4° core step per selection, then a dwell. Never a loop. */
  useEffect(() => {
    const core = coreRef.current;
    if (!core) return;
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    rotationRef.current = rotationRef.current === 4 ? 0 : 4;
    if (motionRef.current === "reduced") {
      core.style.transform = `rotate(${rotationRef.current}deg)`;
      return;
    }
    const turn = animate(core, {
      rotate: rotationRef.current,
      duration: 700,
      easing: "easeInOutQuad",
    });
    return () => {
      turn.pause();
    };
  }, [selectedId]);

  const select = (id: string) => setSelectedId(id);

  /**
   * FX-04 keyboard/screen-reader trigger. The DOM half is an illustrative core
   * highlight plus the status message; the sampled-point engine belongs to the
   * scene and listens to these events. The reading panel is never dimmed.
   * Reduced/OFF write the reassembled end state synchronously.
   */
  const probe = () => {
    timeline.reset();
    effectBus.trigger("disintegration", 1);
    timeline.start("disintegration");
    if (!animated) {
      setProbing(false);
      setProbeStatus("Probing … reassembled");
      timeline.end("disintegration");
      return;
    }
    setProbing(true);
    setProbeStatus("Probing …");
    timeline.after(1800, () => {
      setProbing(false);
      setProbeStatus("Probing … reassembled");
      timeline.end("disintegration");
    });
  };

  // Travelling dash: along the query-time route for query stages, down the
  // build-time chain for build stages — never from a query through training.
  const dashPoints = (() => {
    if (isQueryTimeStage(selected.id)) return retrievalPoints(selectedIndex);
    if (isBuildTimeStage(selected.id)) {
      const from = Math.max(0, selectedIndex - 1);
      const to = selectedIndex === 0 ? 1 : selectedIndex;
      return `${buildAnchor(from)} ${buildAnchor(to)}`;
    }
    return retrievalPoints(selectedIndex);
  })();

  const buildStageLabels = engineStages
    .filter((stage) => isBuildTimeStage(stage.id))
    .map((stage) => stage.label.replace(/^\d+ \/ /, ""));
  const queryStageLabels = engineStages
    .filter((stage) => isQueryTimeStage(stage.id))
    .map((stage) => stage.label.replace(/^\d+ \/ /, ""));

  return (
    <div className={styles.viz} ref={energyRef}>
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
          viewBox="0 0 760 348"
          // role="group", not "img": the SVG is a schematic labelled by its
          // aria-label; the one operable control set is the real button
          // list below (SVG strata are aria-hidden indicators only).
          role="group"
          aria-label={`Schematic layered architecture: ${engineStages.length} separated strata. A build-time chain (${buildStageLabels.join(", ")}) builds the retrieval store; a separate query-time path runs from the query node through ${queryStageLabels.join(" and ")} to the faceted model core. Offline fine-tuning is not on the query-time path. The selected layer is highlighted.`}
        >
          <defs>
            <marker id="build-arrow-alloy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path className={styles.arrowAlloy} d="M 0 1 L 9 5 L 0 9 z" />
            </marker>
            <marker id="build-arrow-glacier" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path className={styles.arrowGlacier} d="M 0 1 L 9 5 L 0 9 z" />
            </marker>
          </defs>

          {/* Separately labelled phases. Build-time chain first (behind the
              strata, down their left-front corners); the query-time label
              sits with the query node at the bottom. */}
          <text className={styles.phaseLabel} x={82} y={16} aria-hidden="true">
            BUILD-TIME CHAIN ↓
          </text>

          {/* Query-time pathways ONLY (indexing store + presentation).
              Alloy by default; only the selected path is Glacier. */}
          {engineStages.map((stage, index) => {
            if (!isQueryTimeStage(stage.id)) return null;
            const active = stage.id === selectedId;
            return (
              <polyline
                key={`path-${stage.id}`}
                className={`${styles.retrievalPath} ${active ? styles.retrievalPathActive : styles.retrievalPathFaded}`}
                points={retrievalPoints(index)}
                aria-hidden="true"
              />
            );
          })}

          {/* Build-time chain segments between consecutive build stages. */}
          {engineStages.flatMap((stage, index) => {
            if (!isBuildTimeStage(stage.id)) return [];
            const nextStage = engineStages[index + 1];
            if (!nextStage || !isBuildTimeStage(nextStage.id)) return [];
            const active = stage.id === selectedId || nextStage.id === selectedId;
            return [
              <line
                key={`build-${stage.id}-${nextStage.id}`}
                className={`${styles.buildChainPath} ${active ? styles.buildChainPathActive : ""}`}
                x1={82}
                y1={stratumY(index)}
                x2={82}
                y2={stratumY(index + 1)}
                markerEnd={active ? "url(#build-arrow-glacier)" : "url(#build-arrow-alloy)"}
                aria-hidden="true"
              />,
            ];
          })}

          {/* Separated horizontal strata, tonal steps only. The outer group
              assembles bottom-up on entry; the inner group handles the
              raised/settled selection state. Visual indicators only — the
              button list below is the single operable control set. */}
          {engineStages.map((stage, index) => {
            const active = stage.id === selectedId;
            const stratumStyle = {
              "--i": engineStages.length - 1 - index,
              "--collapse": index < 3 ? "10px" : "-10px",
            } as CSSProperties;
            return (
              <g
                key={stage.id}
                className={`${styles.stratum} ${styles.stratumEnter} ${styles[`stratumTone${index + 1}` as keyof typeof styles]} ${active ? styles.stratumActive : ""}`}
                style={stratumStyle}
                aria-hidden="true"
                tabIndex={-1}
              >
                <g
                  className={`${styles.stratumShift} ${active ? styles.stratumRaised : styles.stratumSettled}`}
                >
                  <path
                    d={`M 82 ${stratumY(index)} L 606 ${stratumY(index) - 18} L 650 ${stratumY(index) + 8} L 126 ${stratumY(index) + 26} Z`}
                  />
                  <text x={132} y={stratumY(index) + 11}>
                    {stage.label.replace(/^\d+ \/ /, "")}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Faceted model core — no sphere, no glow. The outer group carries
              the FX-03 ±15° DOM mirror and the FX-04 probe dim; the inner group
              keeps the documented one-step 4° selection tick. */}
          <g
            className={styles.coreMomentum}
            data-momentum={rotation}
            data-probing={probing ? "true" : undefined}
          >
            <g className={styles.core} ref={coreRef} aria-hidden="true">
              <path d={`M ${coreX} ${coreY - 68} L ${coreX + 64} ${coreY - 34} L ${coreX + 64} ${coreY + 34} L ${coreX} ${coreY + 68} L ${coreX - 64} ${coreY + 34} L ${coreX - 64} ${coreY - 34} Z`} />
              <path className={styles.coreFacetA} d={`M ${coreX} ${coreY - 68} L ${coreX + 64} ${coreY - 34} L ${coreX} ${coreY} Z`} />
              <path className={styles.coreFacetB} d={`M ${coreX} ${coreY} L ${coreX + 64} ${coreY + 34} L ${coreX} ${coreY + 68} Z`} />
              <path className={styles.coreFacetC} d={`M ${coreX} ${coreY - 68} L ${coreX - 64} ${coreY - 34} L ${coreX} ${coreY} Z`} />
            </g>
          </g>

          {/* FX-03 DOM orientation dial. The long Frost needle makes the
              ±15° command legible and measurable; the ticks are illustrative
              marks, not a measured result. No second Glacier role is added. */}
          <g className={styles.momentumDial} aria-hidden="true">
            <path
              className={styles.dialArc}
              d={`M ${coreX - 88} ${coreY + 36} A 88 88 0 0 1 ${coreX + 88} ${coreY + 36}`}
            />
            {[-15, -10, -5, 0, 5, 10, 15].map((tick) => {
              const radians = ((tick - 90) * Math.PI) / 180;
              const inner = 78;
              const outer = 88;
              return (
                <line
                  key={tick}
                  className={tick === 0 ? styles.dialTickCentre : styles.dialTick}
                  x1={coreX + Math.cos(radians) * inner}
                  y1={coreY + Math.sin(radians) * inner}
                  x2={coreX + Math.cos(radians) * outer}
                  y2={coreY + Math.sin(radians) * outer}
                />
              );
            })}
          </g>
          <g
            className={styles.dialNeedleGroup}
            data-momentum={rotation}
            style={{ transformOrigin: `${coreX}px ${coreY}px` }}
            aria-hidden="true"
          >
            <path
              className={styles.dialWedge}
              d={`M ${coreX} ${coreY} L ${coreX} ${coreY - 126} A 126 126 0 0 1 ${coreX + 42} ${coreY - 119} Z`}
            />
            <line className={styles.dialNeedle} x1={coreX} y1={coreY} x2={coreX} y2={coreY - 126} />
            <circle className={styles.dialPivot} cx={coreX} cy={coreY} r={6} />
          </g>

          {/* One travelling dash, replayed once per selection: down the
              build-time chain for build stages, along the query-time route
              to the core for query stages. Painted above the strata so the
              single Glacier dash stays legible. */}
          <polyline
            key={`dash-${selectedId}`}
            className={styles.retrievalDash}
            points={dashPoints}
            pathLength={1}
            aria-hidden="true"
          />

          <g className={styles.queryNode} aria-hidden="true">
            <circle cx={queryX} cy={queryY} r={9} />
            <text x={queryX + 16} y={queryY + 3}>
              QUERY-TIME PATH · SCHEMATIC
            </text>
          </g>
          <path className={styles.energyGuide} d="M 22 340 H 738" aria-hidden="true" />
        </svg>
      </div>

      <p className={styles.illustrativeNote}>
        Schematic geometry: strata, facets and paths are illustrative. No query transcript was supplied
        and this site does not connect to a live LLM.
      </p>

      {/* Phase legend (visible text): build-time work is drawn as its own
          chain, separate from the query-time route. */}
      <div className={styles.phaseLegend}>
        <p>
          <span className={styles.badge}>Build-time chain</span>{" "}
          {buildStageLabels.join(" → ")} — builds the offline model and the retrieval store.
        </p>
        <p>
          <span className={styles.badge}>Query-time path</span> Query → {queryStageLabels.join(" + ")} →
          model core. Offline fine-tuning is not on the query-time path.
        </p>
      </div>

      {/* FX-01: documented layer purposes, never a query or an invention. */}
      <LiquidAnnotations
        label="Architecture annotations (documented)"
        items={engineStages.map((stage) => ({
          id: stage.id,
          label: stage.label,
          value: stage.purpose,
        }))}
      />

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

      <div className={styles.probeControl} role="group" aria-label="Probe control">
        <button
          type="button"
          className={styles.probeButton}
          aria-pressed={probing}
          onClick={probe}
        >
          PROBE / DISPERSE
        </button>
        <p className={styles.probeStatus} role="status" aria-live="polite">
          {probeStatus}
        </p>
        <p className={styles.probeNote}>Illustrative core highlight — no sampled-point result is drawn here.</p>
      </div>

      <section className={styles.engineDetail} aria-live="polite" aria-labelledby="engine-detail-title">
        <div className={styles.detailReveal} key={selectedId}>
          <span className={styles.badge}>Implementation detail / layer {selectedIndex + 1}</span>
          <p id="engine-detail-title" className={styles.detailTitle}>
            {selected.label}
          </p>
          <p className={styles.vizNote}>Phase: {stagePhase(selected.id)}</p>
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
        </div>
      </section>

      <div className={styles.engineFooter}>
        <table className={styles.dataTable}>
          <caption>Published GGUF quantizations</caption>
          <thead>
            <tr>
              <th scope="col">Build</th>
              <th scope="col">Size</th>
              <th scope="col">Source</th>
            </tr>
          </thead>
          <tbody>
            {quantizations.map((quantization) => (
              <tr key={quantization.label}>
                <th scope="row">{quantization.label}</th>
                <td>{quantization.size}</td>
                <td>{quantization.source}</td>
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
