"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ApertureIndex } from "@/components/experiences/ApertureIndex";
import { EvidenceNetwork } from "@/components/research/EvidenceNetwork";
import { KnowledgeEngine } from "@/components/research/KnowledgeEngine";
import { ThermalEnvironment } from "@/components/research/ThermalEnvironment";
import { projects } from "@/data/projects";
import type { ProjectSlug } from "@/types";
import { viewTitle, type TerminalView } from "./terminal-commands";
import styles from "./terminal.module.css";

interface TerminalStageProps {
  view: TerminalView;
  onOpenStation: (slug: ProjectSlug) => void;
  onOpenResearch: () => void;
  onOpenAperture: (inspect: boolean) => void;
  onExit: () => void;
}

const STAGE_INDEX: Record<TerminalView["mode"], string> = {
  idle: "00",
  research: "01",
  station: "02",
  aperture: "03",
};

const APERTURE_PARTS = [
  "Graduated ring / 72 marks",
  "Datum registration",
  "Four world bands",
  "Calibration sweep",
  "Orbital trace",
  "Probe / contour rings",
  "Six-blade lens",
] as const;

function projectOf(slug: ProjectSlug) {
  return projects.find((project) => project.slug === slug) ?? projects[0];
}

/**
 * A station mounted in the terminal stage. It owns its local instrument
 * controls; the parent remounts it per station, so no cross-stage state leaks.
 */
function StationStage({ station }: { station: (typeof projects)[number] }) {
  const [exploded, setExploded] = useState(false);
  const [rotation, setRotation] = useState<-15 | 0 | 15>(0);

  return (
    <div className={styles.stageStation}>
      <div className={styles.instrumentFrame}>
        {station.slug === "parallm-pybamm" ? <EvidenceNetwork /> : null}
        {station.slug === "cheme-llm" ? <KnowledgeEngine rotation={rotation} /> : null}
        {station.slug === "battery-thermal" ? <ThermalEnvironment exploded={exploded} /> : null}
      </div>

      {station.slug === "cheme-llm" ? (
        <div className={styles.stageControls} role="group" aria-label="Knowledge engine rotation">
          <span className={styles.controlLabel}>Momentum</span>
          {([-15, 0, 15] as const).map((angle) => (
            <button
              key={angle}
              type="button"
              aria-pressed={rotation === angle}
              onClick={() => setRotation(angle)}
            >
              {angle > 0 ? `+${angle}` : angle}
            </button>
          ))}
        </div>
      ) : null}

      {station.slug === "battery-thermal" ? (
        <div className={styles.stageControls} role="group" aria-label="Specimen view">
          <span className={styles.controlLabel}>Specimen</span>
          <button type="button" aria-pressed={!exploded} onClick={() => setExploded(false)}>
            Assembled
          </button>
          <button type="button" aria-pressed={exploded} onClick={() => setExploded(true)}>
            Exploded
          </button>
        </div>
      ) : null}

      <div className={styles.stationRecord}>
        <p className={styles.stationRecordIndex}>
          {station.index} / {station.station}
        </p>
        <p className={styles.stationRecordTitle}>{station.title}</p>
        <p className={styles.stationRecordSummary}>{station.summary}</p>
        <p className={styles.stationRecordTools}>
          <span>Tools</span> {station.tools.join(" · ")}
        </p>
        <Link className={styles.stageLink} href={`/research/${station.slug}`}>
          Open the full station route ↗
        </Link>
      </div>
    </div>
  );
}

/**
 * The aperture plate with a live pointer reading in inspect mode. The plate is
 * the existing drawn instrument; the readout is derived from the pointer, not
 * from a second 3D scene.
 */
function ApertureStage({
  inspect,
  onOpenAperture,
}: {
  inspect: boolean;
  onOpenAperture: (inspect: boolean) => void;
}) {
  const [reading, setReading] = useState<{ angle: number; radius: number } | null>(null);

  const onPlateMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    const angle = ((Math.atan2(y, x) * 180) / Math.PI + 450) % 360;
    const radius = Math.min(1, Math.hypot(x, y) * 2);
    setReading({ angle: Math.round(angle), radius: Math.round(radius * 100) / 100 });
  };

  // Keyboard readout (T-04): the plate is focusable with slider semantics.
  // ArrowLeft/Right adjust the angle, ArrowUp/Down adjust the radius, in
  // the same state the pointer writes; the readout below is a polite live
  // region so keyboard (and pointer) changes are announced.
  const onPlateKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = reading ?? { angle: 0, radius: 0 };
    let next: { angle: number; radius: number } | null = null;
    switch (event.key) {
      case "ArrowRight":
        next = { angle: (current.angle + 5) % 360, radius: current.radius };
        break;
      case "ArrowLeft":
        next = { angle: (current.angle - 5 + 360) % 360, radius: current.radius };
        break;
      case "ArrowUp":
        next = {
          angle: current.angle,
          radius: Math.round(Math.min(1, current.radius + 0.05) * 100) / 100,
        };
        break;
      case "ArrowDown":
        next = {
          angle: current.angle,
          radius: Math.round(Math.max(0, current.radius - 0.05) * 100) / 100,
        };
        break;
      default:
        return;
    }
    event.preventDefault();
    setReading(next);
  };

  const readoutText = reading
    ? `θ ${String(reading.angle).padStart(3, "0")}° · r ${reading.radius.toFixed(2)}`
    : "θ ---° · r --.--";

  return (
    <div className={styles.stageAperture} data-inspect={inspect || undefined}>
      <div
        className={styles.plate}
        data-plate="aperture"
        tabIndex={0}
        role="slider"
        aria-label="Aperture plate angle and radius. Arrow keys adjust: left and right the angle, up and down the radius."
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={reading?.angle ?? 0}
        aria-valuetext={readoutText}
        onPointerMove={onPlateMove}
        onPointerLeave={() => setReading(null)}
        onKeyDown={onPlateKeyDown}
      >
        <ApertureIndex activeId="field" />
        <span className={styles.plateReadout} aria-live="polite">
          {readoutText}
        </span>
      </div>
      <p className={styles.stageNote}>
        {inspect
          ? "Move the pointer across the plate, or focus the plate and use the arrow keys, to read angle and radius. Every band is a world."
          : "Drafting layer first, then the bands, probe and lens. Each group is drawn from the same aperture language as THE FIELD."}
      </p>
      <div className={styles.stageControls} role="group" aria-label="Aperture view">
        <span className={styles.controlLabel}>View</span>
        <button type="button" aria-pressed={!inspect} onClick={() => onOpenAperture(false)}>
          Assemble
        </button>
        <button type="button" aria-pressed={inspect} onClick={() => onOpenAperture(true)}>
          Inspect
        </button>
      </div>
      {inspect ? (
        <ol className={styles.partList}>
          {APERTURE_PARTS.map((part, index) => (
            <li key={part}>
              <span>{String(index + 1).padStart(2, "0")}</span> {part}
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}

/** The visual half of the workstation. Every command that changes this region
 *  also prints a text record in the log, so the stage is never the only source
 *  of information. */
export function TerminalStage({
  view,
  onOpenStation,
  onOpenResearch,
  onOpenAperture,
  onExit,
}: TerminalStageProps) {
  const title = viewTitle(view);
  const stageIndex = STAGE_INDEX[view.mode];
  const station = view.mode === "station" ? projectOf(view.slug) : null;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const previousViewRef = useRef<string | null>(null);

  // Focus fallback (T-03a): stage controls normally return focus to the
  // terminal input from the parent. If a control unmounts with its stage
  // and focus is ever lost to <body> anyway (e.g. a browser-back stage
  // change), land on the stage heading instead of dropping focus entirely.
  // Typed commands keep focus in the input, so they never trigger this.
  useEffect(() => {
    const viewKey = `${view.mode}:${station?.slug ?? ""}:${view.mode === "aperture" && view.inspect ? "inspect" : ""}`;
    const previous = previousViewRef.current;
    previousViewRef.current = viewKey;
    if (previous === null || previous === viewKey) return;
    if (document.activeElement === document.body) {
      titleRef.current?.focus({ preventScroll: true });
    }
  }, [view, station]);

  return (
    <aside className={styles.stage} aria-labelledby="terminal-stage-title">
      <header className={styles.stageHead}>
        <div className={styles.stageHeadText}>
          <p className={styles.stageEyebrow}>STAGE / {stageIndex}</p>
          <h2
            id="terminal-stage-title"
            ref={titleRef}
            tabIndex={-1}
            className={styles.stageTitle}
          >
            {title}
          </h2>
        </div>
        {view.mode !== "idle" ? (
          <button type="button" className={styles.stageExit} onClick={onExit}>
            Exit stage
          </button>
        ) : null}
      </header>

      <div className={styles.stageBody} key={`${view.mode}:${station?.slug ?? ""}:${view.mode === "aperture" && view.inspect ? "inspect" : ""}`}>
        {view.mode === "idle" ? (
          <div className={styles.stageIdle}>
            <div className={styles.plateSmall} aria-hidden="true">
              <ApertureIndex activeId="terminal" />
            </div>
            <p className={styles.stageNote}>
              Command-driven instruments. Type a command, or tap an entry.
            </p>
            <div className={styles.stageQuick}>
              <button type="button" onClick={onOpenResearch}>
                Research index
              </button>
              <button type="button" onClick={() => onOpenAperture(false)}>
                Visualize aperture
              </button>
              <button type="button" onClick={() => onOpenAperture(true)}>
                Inspect aperture
              </button>
            </div>
          </div>
        ) : null}

        {view.mode === "research" ? (
          <div className={styles.stageResearch}>
            <p className={styles.stageNote}>
              Three stations. Select one to mount its instrument here; the full route
              stays available.
            </p>
            <ol className={styles.stationList}>
              {projects.map((project) => (
                <li key={project.slug}>
                  <button
                    type="button"
                    className={styles.stationEntry}
                    onClick={() => onOpenStation(project.slug)}
                  >
                    <span className={styles.stationIndex}>{project.index}</span>
                    <span className={styles.stationName}>{project.title}</span>
                    <span className={styles.stationNote}>{project.subtitle}</span>
                    <span className={styles.stationOpen} aria-hidden="true">
                      ↗
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <Link className={styles.stageLink} href="/research">
              Open the research index route ↗
            </Link>
          </div>
        ) : null}

        {station ? <StationStage key={station.slug} station={station} /> : null}

        {view.mode === "aperture" ? (
          <ApertureStage
            key={view.inspect ? "inspect" : "assemble"}
            inspect={view.inspect}
            onOpenAperture={onOpenAperture}
          />
        ) : null}
      </div>

      <footer className={styles.stageFoot} aria-hidden="true">
        <span>HBK / FIELD SYSTEM</span>
        <span>{station ? `STATION ${station.index}` : "INSTRUMENT STAGE"}</span>
      </footer>
    </aside>
  );
}
