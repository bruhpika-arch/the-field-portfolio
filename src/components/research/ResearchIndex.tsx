"use client";

import Link from "next/link";
import { SceneMount } from "@/components/scene";
import { useField } from "@/components/field-provider";
import { projects } from "@/data/projects";
import styles from "./research.module.css";

/**
 * Wide station index. The DOM apparatus layer carries every critical fact so
 * that nothing exists only inside the 3D canvas; the list below is the
 * conventional, keyboard-first alternative.
 */
export function ResearchIndex() {
  const { state, setHovered, setActiveStation } = useField();

  return (
    <section className={styles.index} aria-label="Research station index">
      <SceneMount className={styles.indexScene} />
      <div className={styles.indexContent}>
        <header className={styles.indexHeading}>
          <span className={styles.vizKicker}>Research / three stations</span>
          <h1>THE FIELD — research instrument</h1>
          <p>
            Three documented apparatuses: an evidence trace for battery parameterisation, a knowledge
            engine for chemical engineering, and a thermal field comparison. Select an apparatus to open
            its inspector, or use the research list below.
          </p>
        </header>

        <div className={styles.apparatusGrid} role="group" aria-label="Apparatuses">
          {projects.map((project) => {
            const highlighted = state.hovered === project.slug || state.selected === project.slug;
            return (
              <Link
                key={project.slug}
                href={`/research/${project.slug}`}
                className={`${styles.apparatus} ${highlighted ? styles.apparatusHovered : ""}`}
                onMouseEnter={() => setHovered(project.slug)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(project.slug)}
                onBlur={() => setHovered(null)}
                onClick={() => {
                  setActiveStation(project.slug);
                  setHovered(null);
                }}
                aria-label={`${project.index} ${project.station}: ${project.title}. Open inspector.`}
              >
                <span className={styles.apparatusIndex}>
                  {project.index} / {project.station}
                </span>
                <h2 className={styles.apparatusTitle}>{project.title}</h2>
                <p className={styles.apparatusSubtitle}>{project.subtitle}</p>
                <p className={styles.apparatusAnnotation}>
                  <span className={highlighted ? styles.apparatusAnnotationVisible : undefined}>
                    {project.summary}
                  </span>
                </p>
              </Link>
            );
          })}
        </div>

        <section aria-labelledby="research-list-title">
          <h2 id="research-list-title" className={styles.vizTitle}>
            Research list
          </h2>
          <p className={styles.vizNote}>
            A conventional text view of the same three stations, provided as an accessible alternative to
            the spatial scene.
          </p>
          <ul className={styles.researchList}>
            {projects.map((project) => (
              <li key={project.slug} className={styles.researchListItem}>
                <span className={styles.listMeta}>
                  {project.index} / {project.station}
                </span>
                <h3>
                  <Link className={styles.link} href={`/research/${project.slug}`}>
                    {project.title}
                  </Link>
                </h3>
                <p>{project.subtitle}</p>
                <p>{project.summary}</p>
                <p>
                  {project.tags.map((tag) => (
                    <span className={styles.tag} key={tag}>
                      {tag}{" "}
                    </span>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </section>
  );
}
