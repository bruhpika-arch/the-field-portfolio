"use client";

import {
  useCallback,
  useEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { KineticText, Reveal } from "@/components/ui";
import { useField } from "@/components/field-provider";
import { projects } from "@/data/projects";
import {
  CLIP_MS,
  dispatchTravelEffects,
  useEffectTimeline,
  useAnimatedMotion,
} from "./effectEvents";
import { StationPreview, type PreviewVariant } from "./StationPreview";
import styles from "./research.module.css";

const variants: PreviewVariant[] = ["evidence", "knowledge", "thermal"];

/**
 * Clean three-station grid in normal flow: preview schematic, then its full
 * text label inside the same link. No fixed-height stage, no absolutely
 * positioned stations, no background 3D ghost trio competing with the DOM
 * previews, and no second duplicated list below — this grid is the index.
 *
 * FX-09: the selected station is mirrored into aria-current, highlighting
 * and the status line at most every 100ms, written through refs only.
 */
export function ResearchIndex() {
  const { setHovered, setActiveStation, setInspectorOpen, effectBus } = useField();
  const animated = useAnimatedMotion();
  const stationRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const mirrored = useRef(0);
  const timeline = useEffectTimeline();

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
    if (statusRef.current) {
      statusRef.current.textContent = `Station ${projects[index].index} / ${projects[index].station} selected`;
    }
  }, []);

  /** FX-02 ambient + genie boundary, then clip/tunnel after a clean handoff. */
  const dispatchTravel = useCallback(
    (from: number, to: number) => {
      dispatchTravelEffects(
        timeline,
        Math.abs(to - from),
        animated,
        () => effectBus.signals.active === "flythrough",
      );
    },
    [animated, effectBus, timeline],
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

  useEffect(() => {
    applyMirror(effectBus.signals.carouselIndex);
    timeline.start("clip");
    if (!animated) {
      timeline.end("clip");
      return;
    }
    timeline.after(CLIP_MS, () => timeline.end("clip"));
  }, [animated, applyMirror, effectBus, timeline]);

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
      <div className={styles.indexBody}>
        <header className={styles.indexMasthead}>
          <span className={styles.vizKicker}>Research / instrument 03 / three stations</span>
          <h1>
            <KineticText as="span" text="Research instrument" reveal delay={120} />
          </h1>
          <p>
            Three documented apparatuses: an evidence trace, a knowledge
            engine, and a thermal field. Select a station to open its
            inspector.
          </p>
        </header>

        <div className={styles.railTop}>
          <span aria-hidden="true">Illustrative previews</span>
          <p className={styles.stationMirrorStatus} ref={statusRef} role="status" aria-live="polite">
            Station 01 / EVIDENCE TRACE selected
          </p>
        </div>

        <div
          className={styles.stationField}
          role="group"
          aria-label="Three research stations. Use the left and right arrow keys to select a station."
          onKeyDown={onFieldKeyDown}
        >
          {projects.map((project, index) => {
            return (
              <Reveal key={project.slug} className={styles.stationReveal} delay={index * 120}>
                <Link
                  href={`/research/${project.slug}`}
                  ref={(element) => {
                    stationRefs.current[index] = element;
                  }}
                  className={styles.station}
                  data-variant={variants[index]}
                  style={{ "--station-index": index } as CSSProperties}
                  aria-current={index === 0 ? "true" : undefined}
                  // No aria-label override: the visible station text (index,
                  // station, title, subtitle, "Inspect station") already
                  // names the link, and the accessible name must contain the
                  // visible text (WCAG 2.5.3).
                  onMouseEnter={() => selectStation(index, "pointer")}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => selectStation(index, "pointer")}
                  onBlur={() => setHovered(null)}
                  onClick={() => openStation(index)}
                >
                  <span className={styles.stationPreview}>
                    <StationPreview variant={variants[index]} />
                    <span className={styles.stationApproach} aria-hidden="true" />
                  </span>
                  <span className={styles.stationLabel}>
                    <span className={styles.stationNumber}>{project.index}</span>
                    <span className={styles.stationCategory}>{project.station}</span>
                    <span className={styles.stationTitle}>
                      <KineticText as="span" text={project.title} reveal inView />
                    </span>
                    <span className={styles.stationDescription}>{project.subtitle}</span>
                    <span className={styles.stationCta}>Inspect station {project.index} ↗</span>
                  </span>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
