import Link from "next/link";
import { SectionSync } from "@/components/section-sync";
import SceneMount from "@/components/scene/SceneMount";
import { SceneGate, SwarmConstruction } from "@/components/shell";
import { IrisReveal, KineticText } from "@/components/ui";
import { site } from "@/data/site";
import styles from "./page.module.css";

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
          {/* Real, non-visual phase anchors. Position:absolute keeps them out
              of flow, so the composition and document height are unchanged. */}
          <h2 id="phase-threshold" className="field-sr-only" aria-current="step">
            Phase 00 — Threshold: observation field at rest.
          </h2>
          <h2 id="phase-observation" className="field-sr-only">
            Phase 01 — Observation: apparatus establishing.
          </h2>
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
      </div>

      {/* FX-02 journey: transparent waypoints over the fixed flythrough
          canvas. Camera presets WP1–WP3 land near these stops. */}
      <section className={styles.journey} aria-label="Journey through the field">
        <div className={styles.journeyStop}>
          <div className={styles.journeyStopInner}>
            <p className={styles.journeyEyebrow}>Waypoint 01 — Approach</p>
            <p className={styles.journeyText}>
              The camera closes on the aperture. Keep scrolling to travel
              through the structure.
            </p>
          </div>
        </div>
        <div className={styles.journeyStop}>
          <div className={styles.journeyStopInner}>
            <p className={styles.journeyEyebrow}>Waypoint 02 — Between structures</p>
            <p className={styles.journeyText}>
              Past the gimbal arcs and the probe, the field opens toward the
              research stations.
            </p>
          </div>
        </div>
        <div className={styles.journeyStop}>
          <div className={styles.journeyStopInner}>
            <p className={styles.journeyEyebrow}>Waypoint 03 — Stations</p>
            <p className={styles.journeyText}>
              Three documented apparatuses wait below: evidence, knowledge
              and thermal.
            </p>
          </div>
        </div>
      </section>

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
                delay={800}
                scaleFrom={1}
                scaleTo={0.985}
              />
            </IrisReveal>
            <h2 id="phase-calibration" className="field-sr-only">
              Phase 02 — Calibration: probe active.
            </h2>
            <h2 id="phase-stations" className="field-sr-only">
              Phase 03 — Research stations.
            </h2>
            <h2 id="phase-profile" className="field-sr-only">
              Phase 04 — Profile: field retreats.
            </h2>
            <h2 id="phase-signal" className="field-sr-only">
              Phase 05 — Signal: open channel.
            </h2>
            <KineticText
              as="p"
              text="Each station is a self-contained body of work with its own evidence structure. Open the index or enter an inspector directly."
              reveal
              delay={900}
            />
          </header>

          <ol className={styles.stationList}>
            <li>
              <Link href="/research/parallm-pybamm" data-swarm-station="01 / EVIDENCE TRACE">
                <span className={styles.stationIndex}>01</span>
                <span className={styles.stationName}>ParaLLM-PyBaMM</span>
                <span className={styles.stationNote}>Evidence trace / provenance</span>
                <span aria-hidden="true">↗</span>
              </Link>
            </li>
            <li>
              <Link href="/research/cheme-llm" data-swarm-station="02 / KNOWLEDGE ENGINE">
                <span className={styles.stationIndex}>02</span>
                <span className={styles.stationName}>ChemE-LLM</span>
                <span className={styles.stationNote}>Knowledge engine / RAG</span>
                <span aria-hidden="true">↗</span>
              </Link>
            </li>
            <li>
              <Link href="/research/battery-thermal" data-swarm-station="03 / THERMAL FIELD">
                <span className={styles.stationIndex}>03</span>
                <span className={styles.stationName}>Battery thermal modelling</span>
                <span className={styles.stationNote}>Thermal field / Si-C vs graphite</span>
                <span aria-hidden="true">↗</span>
              </Link>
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
