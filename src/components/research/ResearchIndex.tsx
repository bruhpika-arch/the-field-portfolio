"use client";

import {
  useCallback,
  useEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { SceneMount } from "@/components/scene";
import { KineticText } from "@/components/ui";
import { SceneGate } from "@/components/shell";
import { useField } from "@/components/field-provider";
import { projects } from "@/data/projects";
import { emitV3Effect, useAnimatedMotion } from "./effectEvents";
import { StationPreview, type PreviewVariant } from "./StationPreview";
import styles from "./research.module.css";

const variants: PreviewVariant[] = ["evidence", "knowledge", "thermal"];
const railTicks = ["0.00", "0.25", "0.50", "0.75", "1.00"];

/**
 * One measurement stage with three spatially separated apparatuses, not a card
 * grid. Hover/focus/arrow keys select a station; the text list below is the
 * complete keyboard/screen-reader equivalent and mirrors the same selection.
 *
 * FX-09: when the 3D cylinder rotates, `effectBus.signals.carouselIndex` is
 * mirrored into aria-current and station highlighting at ≤10 Hz. The mirror
 * writes DOM attributes through refs only; it never sets React state per frame.
 */
export function ResearchIndex() {
  const { setHovered, setActiveStation, setInspectorOpen, effectBus } = useField();
  const animated = useAnimatedMotion();
  const stationRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const railRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const mirrored = useRef(0);
  const travelTimers = useRef<number[]>([]);

  const applyMirror = useCallback((index: number) => {
    mirrored.current = index;
    stationRefs.current.forEach((station, position) => {
      if (!station) return;
      const active = position === index;
      station.classList.toggle(styles.stationActive, active);
      station.dataset.mirrored = active ? "true" : "false";
      if (active) station.setAttribute("aria-current", "true");
      else station.removeAttribute("aria-current");
    });
    linkRefs.current.forEach((link, position) => {
      if (!link) return;
      const active = position === index;
      link.classList.toggle(styles.linkActive, active);
      if (active) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
    railRefs.current.forEach((mark, position) => {
      mark?.setAttribute("data-active", position === index ? "true" : "false");
    });
    if (statusRef.current) {
      statusRef.current.textContent = `Station ${projects[index].index} / ${projects[index].station} selected`;
    }
  }, []);

  /** Advisory exit/genie + short clip or earned tunnel for a facet change. */
  const dispatchTravel = useCallback(
    (from: number, to: number) => {
      const distance = Math.abs(to - from);
      if (distance === 0) return;
      travelTimers.current.forEach((timer) => window.clearTimeout(timer));
      travelTimers.current = [];
      const id = distance > 1 ? "tunnel" : "clip";
      emitV3Effect("genie", "start");
      emitV3Effect(id, "start");
      if (!animated) {
        emitV3Effect(id, "end");
        emitV3Effect("genie", "end");
        return;
      }
      travelTimers.current.push(
        window.setTimeout(() => {
          emitV3Effect(id, "end");
          emitV3Effect("genie", "end");
        }, distance > 1 ? 900 : 420),
      );
    },
    [animated],
  );

  const selectStation = useCallback(
    (index: number, source: "pointer" | "keyboard") => {
      const target = Math.max(0, Math.min(projects.length - 1, index));
      const previous = mirrored.current;
      applyMirror(target);
      effectBus.setCarouselIndex(target);
      if (target !== previous) {
        dispatchTravel(previous, target);
        setActiveStation(projects[target].slug);
      }
      setHovered(source === "pointer" ? projects[target].slug : null);
    },
    [applyMirror, dispatchTravel, effectBus, setActiveStation, setHovered],
  );

  useEffect(() => () => {
    travelTimers.current.forEach((timer) => window.clearTimeout(timer));
  }, []);

  // Initial DOM state is written from the bus (0 on a deep link or first load)
  // before the first paint-sensitive effect; FX-08 entry settle follows.
  useEffect(() => {
    applyMirror(effectBus.signals.carouselIndex);
    emitV3Effect("clip", "start");
    if (!animated) {
      emitV3Effect("clip", "end");
      return;
    }
    const timer = window.setTimeout(() => emitV3Effect("clip", "end"), 420);
    return () => window.clearTimeout(timer);
  }, [animated, applyMirror, effectBus]);

  useEffect(() => {
    if (!animated) {
      applyMirror(effectBus.signals.carouselIndex);
      return;
    }
    let frame = 0;
    let lastWrite = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - lastWrite < 100) return;
      lastWrite = now;
      const index = effectBus.signals.carouselIndex;
      if (index !== mirrored.current) applyMirror(index);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animated, applyMirror, effectBus]);

  const onFieldKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const step = event.key === "ArrowRight" ? 1 : -1;
    const target = (mirrored.current + step + projects.length) % projects.length;
    selectStation(target, "keyboard");
    stationRefs.current[target]?.focus();
  };

  const openStation = (index: number) => {
    selectStation(index, "pointer");
    setInspectorOpen(true);
  };

  return (
    <section className={styles.index} aria-label="Research station index">
      <SceneGate>
        <SceneMount className={styles.indexScene} />
      </SceneGate>
      <div className={styles.indexBody}>
        <header className={styles.indexMasthead}>
          <span className={styles.vizKicker}>Research / instrument 03 / three stations</span>
          <h1>
            <KineticText as="span" text="Research instrument" reveal delay={120} />
          </h1>
          <p>
            Three documented apparatuses occupy one measurement stage: an evidence trace left and near,
            a knowledge engine raised at centre, and a thermal field right and receded. Select a station
            to open its inspector, or use the station index beneath the stage.
          </p>
        </header>

        <div className={styles.instrumentStage} role="group" aria-label="Three spatial research stations">
          <div className={styles.railTop}>
            <span aria-hidden="true">Station rail / 01—03</span>
            <span aria-hidden="true">Illustrative previews</span>
            <span className={styles.stationMirrorStatus} ref={statusRef} role="status" aria-live="polite">
              Station 01 / EVIDENCE TRACE selected
            </span>
          </div>

          <div
            className={styles.stationField}
            role="group"
            aria-label="Station facets. Use the left and right arrow keys to select a station."
            onKeyDown={onFieldKeyDown}
          >
            {projects.map((project, index) => {
              return (
                <Link
                  key={project.slug}
                  href={`/research/${project.slug}`}
                  ref={(element) => {
                    stationRefs.current[index] = element;
                  }}
                  className={styles.station}
                  data-variant={variants[index]}
                  style={{ "--station-index": index } as CSSProperties}
                  aria-current={index === 0 ? "true" : undefined}
                  aria-label={`Station ${project.index}, ${project.station}. ${project.title}. ${project.subtitle} Open inspector.`}
                  onMouseEnter={() => selectStation(index, "pointer")}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => selectStation(index, "pointer")}
                  onBlur={() => setHovered(null)}
                  onClick={() => openStation(index)}
                >
                  <span className={styles.stationPreview}>
                    <StationPreview variant={variants[index]} />
                    <span className={styles.stationApproach} aria-hidden="true" />
                    {(["tl", "tr", "bl", "br"] as const).map((corner) => (
                      <span
                        key={corner}
                        className={styles.cornerMark}
                        data-corner={corner}
                        aria-hidden="true"
                      />
                    ))}
                    <span className={styles.stationSchematic}>Schematic</span>
                  </span>
                  <span className={styles.stationLeader} aria-hidden="true" />
                  <span className={styles.stationLabel}>
                    <span className={styles.stationNumber}>{project.index}</span>
                    <span className={styles.stationCategory}>{project.station}</span>
                    <span className={styles.stationTitle}>
                      <KineticText as="span" text={project.title} reveal delay={200 + index * 110} />
                    </span>
                    <span className={styles.stationDescription}>{project.subtitle}</span>
                    <span className={styles.stationCta}>Inspect station {project.index} ↗</span>
                  </span>
                </Link>
              );
            })}
          </div>

          <div className={styles.stageRail} aria-hidden="true">
            {railTicks.map((tick, index) => (
              <span className={styles.railTick} key={tick}>
                <span
                  className={styles.railMark}
                  ref={(element) => {
                    railRefs.current[index] = element;
                  }}
                  data-active={index === 0 ? "true" : "false"}
                />
                <span className={styles.railValue}>{tick}</span>
              </span>
            ))}
          </div>
        </div>

        <section className={styles.textIndex} aria-labelledby="research-list-title">
          <div className={styles.textIndexHead}>
            <h2 id="research-list-title">Station index</h2>
            <p>A complete text view of the three stations, usable without the spatial stage.</p>
          </div>
          <ol className={styles.researchList}>
            {projects.map((project, index) => (
              <li key={project.slug} className={styles.researchListItem}>
                <span className={styles.listMeta}>
                  {project.index} / {project.station}
                </span>
                <h3>
                  <Link
                    className={styles.link}
                    ref={(element) => {
                      linkRefs.current[index] = element;
                    }}
                    href={`/research/${project.slug}`}
                    aria-current={index === 0 ? "true" : undefined}
                    onFocus={() => selectStation(index, "pointer")}
                    onClick={() => openStation(index)}
                  >
                    <KineticText as="span" text={project.title} />
                  </Link>
                </h3>
                <p>{project.subtitle}</p>
                <p>{project.summary}</p>
                <p className={styles.listTags}>
                  {project.tags.map((tag) => (
                    <span className={styles.tag} key={tag}>
                      {tag}
                    </span>
                  ))}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </section>
  );
}
