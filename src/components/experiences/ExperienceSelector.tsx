"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type MouseEvent } from "react";
import { SectionSync } from "@/components/section-sync";
import { useField } from "@/components/field-provider";
import { IrisReveal, KineticText } from "@/components/ui";
import { experiences } from "@/data/experiences";
import { site } from "@/data/site";
import {
  readExperiencePreference,
  rememberExperience,
  requestExperienceTransition,
} from "@/lib/experience-transition";
import type { ExperienceId } from "@/types";
import { ApertureIndex } from "./ApertureIndex";
import styles from "./experience-selector.module.css";
import { SELECTOR_REPLAY_EVENT, SelectorSwarm } from "@/components/shell/SelectorSwarm";

const subscribePreference = () => () => {};
const getServerPreference = (): ExperienceId | null => null;

/**
 * V5 landing: a title page and an instrument plate, not a card grid.
 *
 * The left column carries the operator statement and the four-world index;
 * the right column is a drawn aperture that previews whichever world is
 * hovered or focused. All four rows are real links in the first paint, so the
 * swarm choreography can decorate the page but never gate it.
 */
export function ExperienceSelector() {
  const { state } = useField();
  const swarmStill = state.motion === "reduced" || state.motionOff;
  const replayLabel = state.motionOff
    ? "Agent swarm is off — motion is set to off"
    : swarmStill
      ? "Agent swarm is off — motion is set to reduced"
      : "Replay the agent swarm construction";
  const [previewId, setPreviewId] = useState<ExperienceId | null>(null);
  const [clickedId, setClickedId] = useState<ExperienceId | null>(null);
  const storedPreference = useSyncExternalStore(
    subscribePreference,
    readExperiencePreference,
    getServerPreference,
  );
  const preferredId = clickedId ?? storedPreference;
  const activeId = previewId ?? "field";

  const onPortalClick = (event: MouseEvent, experience: (typeof experiences)[number]) => {
    // Modified clicks keep the browser's new-tab/new-window behaviour.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    rememberExperience(experience.id);
    setClickedId(experience.id);
    requestExperienceTransition(experience.href, experience.title);
  };

  return (
    <div className={styles.selector} data-preview={previewId ?? "none"}>
      <SectionSync section="selector" />

      <div className={styles.cover}>
        <header className={styles.identity} data-selector="masthead">
          <p className={styles.eyebrow} data-selector-part="eyebrow">
            HBK / FIELD SYSTEM — INDEX OF FOUR WORLDS
          </p>

          <IrisReveal as="h1" blade={0} className={styles.title}>
            <KineticText
              as="span"
              className={styles.titleLine}
              text="Harshith"
              reveal
              delay={140}
            />
            <KineticText
              as="span"
              className={styles.titleLine}
              text="Bhardwaz"
              reveal
              delay={200}
            />
            <KineticText
              as="span"
              className={styles.titleLine}
              text="Kenkari"
              reveal
              delay={260}
            />
          </IrisReveal>

          <div className={styles.brief}>
            <div data-selector="discipline">
              <KineticText
                as="p"
                className={styles.discipline}
                text={site.discipline}
                reveal
                delay={320}
              />
            </div>
            <div data-selector="invitation">
              <KineticText
                as="p"
                className={styles.invitation}
                text="Choose how you want to enter."
                reveal
                delay={430}
              />
            </div>
            <p className={styles.intro} data-selector-part="intro">
              {site.introduction} Four experiences, one record: an instrument,
              a publication, a console and a specimen bench.
            </p>
          </div>
        </header>

        <aside className={styles.instrumentPanel} data-selector="instrument">
          <div className={styles.instrumentHead}>
            <span className={styles.instrumentLabel}>00 / APERTURE INDEX</span>
            <button
              type="button"
              className={styles.replayChip}
              onClick={() => window.dispatchEvent(new Event(SELECTOR_REPLAY_EVENT))}
              disabled={swarmStill}
              aria-label={replayLabel}
              title={replayLabel}
            >
              <span className={styles.replayIcon} aria-hidden="true">
                ↻
              </span>
              {swarmStill ? "Swarm off" : "Replay agent swarm"}
            </button>
          </div>

          <ApertureIndex activeId={activeId} />

          <div className={styles.readout} data-selector="readout">
            <span className={styles.readoutIndex}>
              {experiences.find((experience) => experience.id === activeId)?.index} / 04
            </span>
            <p className={styles.readoutTitle}>
              {experiences.find((experience) => experience.id === activeId)?.title}
            </p>
            <p className={styles.readoutDescription}>
              {experiences.find((experience) => experience.id === activeId)?.description}
            </p>
            <span className={styles.readoutHint}>Select an entry in the index →</span>
          </div>
        </aside>

        <nav
          className={styles.worldIndex}
          aria-labelledby="world-index-title"
          data-selector="index"
        >
          <div className={styles.indexHead}>
            <h2 id="world-index-title" className={styles.indexTitle}>
              Index of worlds
            </h2>
            <span className={styles.indexCount}>04 entries / select to enter</span>
          </div>
          <ol className={styles.worldList}>
            {experiences.map((experience) => {
              const preferred = preferredId === experience.id;
              return (
                <li
                  key={experience.id}
                  data-selector-row
                  data-active={previewId === experience.id || undefined}
                  data-preferred={preferred || undefined}
                >
                  <Link
                    href={experience.href}
                    className={styles.worldLink}
                    data-experience={experience.id}
                    onClick={(event) => onPortalClick(event, experience)}
                    onMouseEnter={() => setPreviewId(experience.id)}
                    onMouseLeave={() =>
                      setPreviewId((current) =>
                        current === experience.id ? null : current,
                      )
                    }
                    onFocus={() => setPreviewId(experience.id)}
                    onBlur={() =>
                      setPreviewId((current) =>
                        current === experience.id ? null : current,
                      )
                    }
                  >
                    <span className={styles.rowIndex} data-row-part="index">
                      {experience.index}
                    </span>
                    <span className={styles.rowTitle} data-row-part="title">
                      {experience.title}
                    </span>
                    <span className={styles.rowShort} data-row-part="short">
                      {experience.short}
                    </span>
                    <span className={styles.rowEnter} data-row-part="enter" aria-hidden="true">
                      ↗
                    </span>
                    <span className={styles.rowDescription}>{experience.description}</span>
                    {preferred ? <span className={styles.srOnly}>Last entered.</span> : null}
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      <footer className={styles.directLinks} data-selector="direct">
        <span className={styles.directLabel}>Direct access —</span>
        <Link href="/research">Research index</Link>
        <Link href="/profile">Profile</Link>
        <Link href="/contact">Contact</Link>
        <Link href="/motion-lab">Motion Lab</Link>
      </footer>

      <SelectorSwarm />
    </div>
  );
}
