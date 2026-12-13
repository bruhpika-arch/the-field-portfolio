"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type MouseEvent } from "react";
import { SectionSync } from "@/components/section-sync";
import { useField } from "@/components/field-provider";
import { IrisReveal, KineticText } from "@/components/ui";
import { experiences, type Experience } from "@/data/experiences";
import { site } from "@/data/site";
import {
  readExperiencePreference,
  rememberExperience,
  requestExperienceTransition,
} from "@/lib/experience-transition";
import type { ExperienceId } from "@/types";
import styles from "./experience-selector.module.css";
import { SELECTOR_REPLAY_EVENT, SelectorSwarm } from "@/components/shell/SelectorSwarm";

/** Miniature animated environment per portal (Sequence B previews).
 *  Pure CSS/DOM — the selector works fully without WebGL. */
function PortalScene({ id }: { id: ExperienceId }) {
  if (id === "field") {
    return (
      <div className={styles.sceneField} data-portal-part="scene" data-scene="sceneField" aria-hidden="true">
        <span className={styles.ringOuter} />
        <span className={styles.ringDashed} />
        <span className={styles.ringCore} />
        <span className={styles.orbitDot} />
      </div>
    );
  }
  if (id === "editorial") {
    return (
      <div className={styles.sceneEditorial} data-portal-part="scene" data-scene="sceneEditorial" aria-hidden="true">
        <span className={styles.edLineWide} />
        <span className={styles.edLineMed} />
        <span className={styles.edLineNarrow} />
        <span className={styles.edRule} />
      </div>
    );
  }
  if (id === "terminal") {
    return (
      <div className={styles.sceneTerminal} data-portal-part="scene" data-scene="sceneTerminal" aria-hidden="true">
        <span>$ whoami</span>
        <span>$ open field</span>
        <span className={styles.termCursor}>▋</span>
      </div>
    );
  }
  return (
    <div className={styles.sceneLab} data-portal-part="scene" data-scene="sceneLab" aria-hidden="true">
      <span className={styles.labBarTall} />
      <span className={styles.labBarMid} />
      <span className={styles.labBarLow} />
      <span className={styles.labSpecimen} />
    </div>
  );
}

const subscribePreference = () => () => {};
const getServerPreference = (): ExperienceId | null => null;

export function ExperienceSelector() {
  const { state } = useField();
  const swarmStill = state.motion === "reduced" || state.motionOff;
  const replayLabel = state.motionOff
    ? "Agent swarm is off — motion is set to off"
    : swarmStill
      ? "Agent swarm is off — motion is set to reduced"
      : "Replay the agent swarm construction";
  const [previewId, setPreviewId] = useState<ExperienceId | null>(null);
  const [tappedId, setTappedId] = useState<ExperienceId | null>(null);
  const [clickedId, setClickedId] = useState<ExperienceId | null>(null);
  const storedPreference = useSyncExternalStore(
    subscribePreference,
    readExperiencePreference,
    getServerPreference,
  );
  const preferredId = clickedId ?? storedPreference;

  const onPortalClick = (event: MouseEvent, experience: Experience) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const touchLike = window.matchMedia("(hover: none)").matches;
    // Mobile Sequence B: first tap previews, second tap enters.
    if (touchLike && tappedId !== experience.id) {
      event.preventDefault();
      setTappedId(experience.id);
      setPreviewId(experience.id);
      return;
    }
    event.preventDefault();
    rememberExperience(experience.id);
    setClickedId(experience.id);
    requestExperienceTransition(experience.href, experience.title);
  };

  return (
    <div className={styles.selector} data-preview={previewId ?? "none"}>
      <SectionSync section="selector" />

      <header className={styles.masthead} data-selector="masthead">
        <div className={styles.mastheadTop}>
          <p className={styles.eyebrow} data-selector-part="eyebrow">
            HBK / FIELD SYSTEM — ONE PORTFOLIO, FOUR WORLDS
          </p>
          <button
            type="button"
            className={styles.replayChip}
            onClick={() =>
              window.dispatchEvent(new Event(SELECTOR_REPLAY_EVENT))
            }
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
        <IrisReveal as="h1" blade={0} className={styles.title}>
          <KineticText
            as="span"
            className={styles.titleLine}
            text={site.owner}
            reveal
            delay={150}
          />
        </IrisReveal>
        <div data-selector="discipline">
        <KineticText
          as="p"
          className={styles.discipline}
          text={site.discipline}
          reveal
          delay={300}
        />
        </div>
        <div data-selector="invitation">
        <KineticText
          as="p"
          className={styles.invitation}
          text="Choose how you want to explore."
          reveal
          delay={450}
        />
        </div>
        <p className={styles.intro} data-selector-part="intro">
          {site.introduction}
        </p>
      </header>

      <ol className={styles.portals} aria-label="Portfolio experiences">
        {experiences.map((experience, index) => {
          const previewed = previewId === experience.id;
          return (
            <li
              key={experience.id}
              data-selector-portal={experience.index}
              className={styles.portalSlot}
              data-previewed={previewed || undefined}
              style={{ animationDelay: `${index * 160}ms` }}
            >
              <Link
                href={experience.href}
                className={styles.portal}
                data-experience={experience.id}
                onClick={(event) => onPortalClick(event, experience)}
                onMouseEnter={() => setPreviewId(experience.id)}
                onMouseLeave={() =>
                  setPreviewId((current) =>
                    current === experience.id && tappedId !== experience.id
                      ? null
                      : current,
                  )
                }
                onFocus={() => setPreviewId(experience.id)}
                onBlur={() =>
                  setPreviewId((current) =>
                    current === experience.id && tappedId !== experience.id
                      ? null
                      : current,
                  )
                }
              >
                <span className={styles.portalIndex} data-portal-part="index">
                  {experience.index}
                </span>
                <PortalScene id={experience.id} />
                <span className={styles.portalTitle} data-portal-part="title">
                  {experience.title}
                </span>
                <span className={styles.portalShort} data-portal-part="short">
                  {experience.short}
                </span>
                <span
                  className={styles.portalDescription}
                  data-portal-part="description"
                >
                  {experience.description}
                </span>
                <span
                  className={styles.portalEnter}
                  data-portal-part="enter"
                  aria-hidden="true"
                >
                  Enter ↗
                </span>
                {preferredId === experience.id ? (
                  <span className={styles.portalPreferred}>Last visited</span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ol>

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
