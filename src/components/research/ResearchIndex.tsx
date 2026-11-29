"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import { SceneMount } from "@/components/scene";
import { KineticText } from "@/components/ui";
import { useField } from "@/components/field-provider";
import { projects } from "@/data/projects";
import type { ProjectSlug } from "@/types";
import { StationPreview, type PreviewVariant } from "./StationPreview";
import styles from "./research.module.css";

const variants: PreviewVariant[] = ["evidence", "knowledge", "thermal"];
const railTicks = ["0.00", "0.25", "0.50", "0.75", "1.00"];

/**
 * One measurement stage with three spatially separated apparatuses, not a card
 * grid. Hover or focus changes the active station; the text list below is the
 * complete keyboard/screen-reader equivalent and mirrors the same selection.
 */
export function ResearchIndex() {
  const { setHovered, setActiveStation, setInspectorOpen } = useField();
  const [active, setActive] = useState<ProjectSlug>(projects[0].slug);

  const activate = (slug: ProjectSlug) => {
    setActive(slug);
    setHovered(slug);
    setActiveStation(slug);
  };

  return (
    <section className={styles.index} aria-label="Research station index">
      <SceneMount className={styles.indexScene} />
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
          <div className={styles.railTop} aria-hidden="true">
            <span>Station rail / 01—03</span>
            <span>Illustrative previews</span>
          </div>

          <div className={styles.stationField}>
            {projects.map((project, index) => {
              const isActive = active === project.slug;
              return (
                <Link
                  key={project.slug}
                  href={`/research/${project.slug}`}
                  className={`${styles.station} ${isActive ? styles.stationActive : ""}`}
                  data-variant={variants[index]}
                  style={{ "--station-index": index } as CSSProperties}
                  aria-current={isActive ? "true" : undefined}
                  aria-label={`Station ${project.index}, ${project.station}. ${project.title}. ${project.subtitle} Open inspector.`}
                  onMouseEnter={() => activate(project.slug)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => activate(project.slug)}
                  onBlur={() => setHovered(null)}
                  onClick={() => {
                    setActive(project.slug);
                    setActiveStation(project.slug);
                    setInspectorOpen(true);
                    setHovered(null);
                  }}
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
                <span className={styles.railMark} data-active={index === projects.findIndex((p) => p.slug === active)} />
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
            {projects.map((project) => (
              <li key={project.slug} className={styles.researchListItem}>
                <span className={styles.listMeta}>
                  {project.index} / {project.station}
                </span>
                <h3>
                  <Link
                    className={`${styles.link} ${active === project.slug ? styles.linkActive : ""}`}
                    href={`/research/${project.slug}`}
                    aria-current={active === project.slug ? "true" : undefined}
                    onFocus={() => activate(project.slug)}
                    onClick={() => {
                      setActive(project.slug);
                      setActiveStation(project.slug);
                      setInspectorOpen(true);
                    }}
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
