import Link from "next/link";
import { SectionSync } from "@/components/section-sync";
import { ScrollProbe } from "@/components/scroll-probe";
import SceneMount from "@/components/scene/SceneMount";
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
      <ScrollProbe />

      <div className={styles.field}>
        <div className={styles.sceneLayer} aria-hidden="true">
          <SceneMount />
        </div>

        <div className={styles.scale} aria-hidden="true">
          {scaleMarks.map((value, index) => (
            <span className={styles.scaleMark} key={index}>
              <span className={styles.scaleLeader} />
              {value && <span className={styles.scaleValue}>{value}</span>}
            </span>
          ))}
        </div>

        <section className={styles.label} aria-labelledby="field-title">
          <p className={styles.kicker}>FIELD / 00 — OBSERVATION</p>
          <h1 id="field-title" className={styles.title}>
            <span>Harshith Bhardwaz</span>
            <span>Kenkari</span>
          </h1>
          <p className={styles.discipline}>
            Chemical Engineering / Computational Modelling / Applied AI
          </p>
          <p className={styles.description}>{site.introduction}</p>
          <Link className={styles.cta} href="/research">
            <span className={styles.ctaIndex}>01</span>
            <span>Explore Research</span>
            <span className={styles.ctaArrow} aria-hidden="true">↗</span>
          </Link>
        </section>
      </div>

      <section className={styles.traverse} aria-labelledby="traverse-title">
        <div className={styles.traverseInner}>
          <header className={styles.traverseHead}>
            <p className={styles.kicker}>FIELD / 01 — RESEARCH STATIONS</p>
            <h2 id="traverse-title">Three apparatuses. One measurement field.</h2>
            <p>
              Each station is a self-contained body of work with its own evidence
              structure. Open the index or enter an inspector directly.
            </p>
          </header>

          <ol className={styles.stationList}>
            <li>
              <Link href="/research/parallm-pybamm">
                <span className={styles.stationIndex}>01</span>
                <span className={styles.stationName}>ParaLLM-PyBaMM</span>
                <span className={styles.stationNote}>Evidence trace / provenance</span>
                <span aria-hidden="true">↗</span>
              </Link>
            </li>
            <li>
              <Link href="/research/cheme-llm">
                <span className={styles.stationIndex}>02</span>
                <span className={styles.stationName}>ChemE-LLM</span>
                <span className={styles.stationNote}>Knowledge engine / RAG</span>
                <span aria-hidden="true">↗</span>
              </Link>
            </li>
            <li>
              <Link href="/research/battery-thermal">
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
