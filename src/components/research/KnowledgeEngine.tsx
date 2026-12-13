"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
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
const queryY = 286;

function stratumY(index: number) {
  return 32 + index * 54;
}

function retrievalPoints(index: number): string {
  const y = stratumY(index);
  return `${queryX},${queryY} ${queryX + 36},${y + 26} ${430 + index * 28},${y + 26} ${coreX - 66},${coreY}`;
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

  const onSlabKeyDown = (event: KeyboardEvent<SVGGElement>, id: string) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      select(id);
    }
  };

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
          viewBox="0 0 760 300"
          // role="group", not "img": the SVG contains focusable layer
          // buttons; role="img" would flatten them out of the a11y tree.
          role="group"
          aria-label="Schematic layered architecture: four separated strata, a faceted model core and retrieval paths branching from a query node. The selected layer's path is highlighted."
        >
          {/* Retrieval pathways. Alloy by default; only the selected path is Glacier. */}
          {engineStages.map((stage, index) => {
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

          {/* Four separated horizontal strata, tonal steps only. The outer
              group assembles bottom-up on entry; the inner group handles the
              raised/settled selection state. */}
          {engineStages.map((stage, index) => {
            const active = stage.id === selectedId;
            const stratumStyle = {
              "--i": engineStages.length - 1 - index,
              "--collapse": index < 2 ? "12px" : "-12px",
            } as CSSProperties;
            return (
              <g
                key={stage.id}
                className={`${styles.stratum} ${styles.stratumEnter} ${styles[`stratumTone${index + 1}` as keyof typeof styles]} ${active ? styles.stratumActive : ""}`}
                style={stratumStyle}
                role="button"
                tabIndex={0}
                aria-pressed={active}
                aria-label={`${stage.label}. Select to read the documented role and technologies.`}
                onClick={() => select(stage.id)}
                onKeyDown={(event) => onSlabKeyDown(event, stage.id)}
              >
                <g
                  className={`${styles.stratumShift} ${active ? styles.stratumRaised : styles.stratumSettled}`}
                >
                  <path
                    d={`M 82 ${stratumY(index)} L 606 ${stratumY(index) - 20} L 650 ${stratumY(index) + 10} L 126 ${stratumY(index) + 30} Z`}
                  />
                  <text x={132} y={stratumY(index) + 12}>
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

          {/* One travelling dash, replayed once per selection, to the core.
              Painted above the strata so the single Glacier dash stays legible. */}
          <polyline
            key={`dash-${selectedId}`}
            className={styles.retrievalDash}
            points={retrievalPoints(selectedIndex)}
            pathLength={1}
            aria-hidden="true"
          />

          <g className={styles.queryNode} aria-hidden="true">
            <circle cx={queryX} cy={queryY} r={9} />
            <text x={queryX + 16} y={queryY + 3}>
              QUERY PATH · SCHEMATIC
            </text>
          </g>
          <path className={styles.energyGuide} d="M 22 294 H 738" aria-hidden="true" />
        </svg>
      </div>

      <p className={styles.illustrativeNote}>
        Schematic geometry: strata, facets and paths are illustrative. No query transcript was supplied
        and this site does not connect to a live LLM.
      </p>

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
