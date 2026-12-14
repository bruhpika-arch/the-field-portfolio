import type { Metadata } from "next";
import Link from "next/link";
import { SectionSync } from "@/components/section-sync";
import SceneMount from "@/components/scene/SceneMount";
import { SceneGate, SwarmConstruction } from "@/components/shell";
import { IrisReveal, KineticText } from "@/components/ui";
import { StationTraverseLink } from "@/components/field/StationTraverseLink";
import { site } from "@/data/site";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Observation Field",
  description:
    "THE FIELD experience: an immersive computational research instrument by Harshith Bhardwaz Kenkari.",
  alternates: { canonical: "/field" },
};

/** Decorative, non-essential measurement scale. Five labelled values on a
 *  nine-tick hairline ruler; the unlabelled ticks are pure instrument detail. */
const scaleMarks = [
  "1.00",
  "",
  "0.75",
  "",
  "0.50",
  "",
  "0.25",
  "",
  "0.00",
] as const;

export default function FieldPage() {
  return (
    <>
      <SectionSync section="field" />

      <div className={styles.field} data-swarm="hero">
        <div className={styles.sceneLayer} aria-hidden="true" data-swarm="scene">
          <SceneGate>
            <SceneMount />
          </SceneGate>
        </div>

        <SwarmConstruction />

        <div className={styles.scale} aria-hidden="true" data-swarm="scale">
          {scaleMarks.map((value, index) => (
            <span className={styles.scaleMark} key={index}>
              <span className={styles.scaleLeader} />
              {value && <span className={styles.scaleValue}>{value}</span>}
            </span>
          ))}
        </div>

        <section className={styles.label} aria-labelledby="field-title" data-swarm="label">
          <KineticText
            as="p"
            className={styles.kicker}
            text="FIELD / 00 — OBSERVATION"
            mode="letter"
            reveal
            delay={120}
            dataSwarm="kicker"
          />
          <IrisReveal
            as="h1"
            id="field-title"
            className={styles.title}
            dataSwarm="name"
            blade={0}
            phase={0}
          >
            <KineticText
              as="span"
              className={styles.titleLine}
              text="Harshith Bhardwaz"
              reveal
              delay={260}
              trackFrom={-0.01}
              trackTo={-0.015}
            />
            <KineticText
              as="span"
              className={styles.titleLine}
              text="Kenkari"
              reveal
              delay={315}
              trackFrom={-0.01}
              trackTo={-0.015}
            />
          </IrisReveal>
          {/* Real, non-visual phase anchors (audit F-05: demoted from h2 so
              they no longer pollute the heading outline; ids kept for
              PhaseReadout). Position:absolute keeps them out of flow, so
              the composition and document height are unchanged. */}
          <p id="phase-threshold" className="field-sr-only">
            Phase 00 — Threshold: observation field at rest.
          </p>
          <p id="phase-observation" className="field-sr-only">
            Phase 01 — Observation: apparatus establishing.
          </p>
          <KineticText
            as="p"
            className={styles.discipline}
            text="Chemical Engineering / Computational Modelling / Applied AI"
            reveal
            delay={420}
            dataSwarm="discipline"
          />
          <KineticText
            as="p"
            className={styles.description}
            text={site.introduction}
            reveal
            delay={520}
          />
          <Link className={styles.cta} href="/research" data-swarm="cta">
            <span className={styles.ctaIndex}>01</span>
            <KineticText
              as="span"
              text="Explore Research"
              reveal
              delay={620}
            />
            <span className={styles.ctaArrow} aria-hidden="true">↗</span>
          </Link>
        </section>

        <aside className={styles.annotations} data-swarm="annotations" aria-label="Instrument annotations">
          <p className={styles.annEyebrow}>INSTRUMENT / 00</p>
          <p className={styles.annTitle}>Aperture Assembly</p>
          <p className={styles.annLine}>Measurement field — stations 01–03 below</p>
        </aside>
      </div>

      {/* FX-02 camera waypoints: real DOM anchors for assistive tech, but
          visually invisible. The flythrough camera travels on native scroll
          from the hero straight into the stations section below — no
          printed waypoint blocks, no extra scroll length. */}
      <div className="field-sr-only">
        <p id="waypoint-approach" className="field-sr-only">Waypoint 01 — Approach: the camera closes on the aperture.</p>
        <p id="waypoint-between" className="field-sr-only">Waypoint 02 — Between structures: past the gimbal arcs toward the stations.</p>
        <p id="waypoint-stations" className="field-sr-only">Waypoint 03 — Stations: evidence, knowledge and thermal apparatuses below.</p>
      </div>

      <section className={styles.traverse} aria-labelledby="traverse-title">
        <div className={styles.traverseInner}>
          <header className={styles.traverseHead}>
            <p className={styles.kicker}>FIELD / 01 — RESEARCH STATIONS</p>
            <IrisReveal as="div" blade={3} phase={3}>
              <KineticText
                as="h2"
                id="traverse-title"
                text="Three apparatuses. One measurement field."
                reveal
                inView
                scaleFrom={1}
                scaleTo={0.985}
              />
            </IrisReveal>
            <p id="phase-calibration" className="field-sr-only">
              Phase 02 — Calibration: probe active.
            </p>
            <p id="phase-stations" className="field-sr-only">
              Phase 03 — Research stations.
            </p>
            <p id="phase-profile" className="field-sr-only">
              Phase 04 — Profile: field retreats.
            </p>
            <p id="phase-signal" className="field-sr-only">
              Phase 05 — Signal: open channel.
            </p>
            <KineticText
              as="p"
              text="Each station is a self-contained body of work with its own evidence structure. Open the index or enter an inspector directly."
              reveal
              inView
              delay={180}
            />
          </header>

          <ol className={styles.stationList}>
            <li>
              <StationTraverseLink
                href="/research/parallm-pybamm"
                carouselIndex={0}
                indexLabel="01"
                name="ParaLLM-PyBaMM"
                note="Evidence trace / provenance"
                swarmStation="01 / EVIDENCE TRACE"
              />
            </li>
            <li>
              <StationTraverseLink
                href="/research/cheme-llm"
                carouselIndex={1}
                indexLabel="02"
                name="ChemE-LLM"
                note="Knowledge engine / RAG"
                swarmStation="02 / KNOWLEDGE ENGINE"
              />
            </li>
            <li>
              <StationTraverseLink
                href="/research/battery-thermal"
                carouselIndex={2}
                indexLabel="03"
                name="Battery thermal modelling"
                note="Thermal field / Si-C vs graphite"
                swarmStation="03 / THERMAL FIELD"
              />
            </li>
          </ol>

          <Link className={styles.indexLink} href="/research">
            Open research index <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>
    </>
  );
}
