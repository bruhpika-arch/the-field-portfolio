import Link from "next/link";
import { SectionSync } from "@/components/section-sync";
import { ScrollProbe } from "@/components/scroll-probe";
import SceneMount from "@/components/scene/SceneMount";
import { site } from "@/data/site";
import styles from "./page.module.css";

export default function FieldPage() {
  return (
    <>
      <SectionSync section="field" />
      <ScrollProbe />
      <div className={styles.field}>
        <div className={styles.sceneLayer} aria-hidden="true">
          <SceneMount />
        </div>

        <div className={styles.frame} aria-hidden="true">
          <span className={styles.frameTop} />
          <span className={styles.frameLeft} />
        </div>

        <section className={styles.editorial} aria-labelledby="field-title">
          <p className={styles.kicker}>
            <span className={styles.pulse} aria-hidden="true" />
            FIELD / 00 — OBSERVATION PLANE
          </p>

          <h1 id="field-title" className={styles.title}>
            <span>Harshith Bhardwaz</span>
            <span className={styles.titleOffset}>Kenkari</span>
          </h1>

          <div className={styles.rule}>
            <span className={styles.ruleLabel}>OPERATOR / HBK</span>
          </div>

          <p className={styles.discipline}>{site.discipline}</p>
          <p className={styles.introduction}>{site.introduction}</p>

          <div className={styles.actions}>
            <Link className={styles.primary} href="/research">
              <span className={styles.actionIndex}>01</span>
              Explore Research
              <span aria-hidden="true">↗</span>
            </Link>
            <Link className={styles.secondary} href="/profile#cv">
              <span className={styles.actionIndex}>02</span>
              View CV
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </section>

        <aside className={styles.readout} aria-label="Instrument readout">
          <div className={styles.readoutBlock}>
            <span className={styles.readoutKey}>APERTURE</span>
            <span className={styles.readoutValue}>ACTIVE / TRACKING</span>
          </div>
          <div className={styles.readoutBlock}>
            <span className={styles.readoutKey}>SUBJECT</span>
            <span className={styles.readoutValue}>HBK — CHEM ENG</span>
          </div>
          <div className={styles.readoutBlock}>
            <span className={styles.readoutKey}>MODE</span>
            <span className={styles.readoutValue}>COMPUTATIONAL FIELD</span>
          </div>
          <div className={styles.readoutBlock}>
            <span className={styles.readoutKey}>INDEX</span>
            <span className={styles.readoutValue}>00 / 04</span>
          </div>
        </aside>

        <p className={styles.scrollHint} aria-hidden="true">
          SCROLL TO TRAVERSE <span>↓</span>
        </p>
      </div>

      <section className={styles.traverse} aria-labelledby="traverse-title">
        <div className={styles.traverseInner}>
          <header className={styles.traverseHead}>
            <p className={styles.kicker}>FIELD / 01 — RESEARCH STATIONS</p>
            <h2 id="traverse-title">Three apparatuses. One measurement field.</h2>
            <p>
              Each station is a self-contained body of work with its own evidence structure. Open the index or enter an inspector directly.
            </p>
          </header>
          <ol className={styles.stationList}>
            <li>
              <Link href="/research/parallm-pybamm">
                <span>01</span>
                <span className={styles.stationName}>ParaLLM-PyBaMM</span>
                <span className={styles.stationNote}>Evidence trace / provenance</span>
                <span aria-hidden="true">↗</span>
              </Link>
            </li>
            <li>
              <Link href="/research/cheme-llm">
                <span>02</span>
                <span className={styles.stationName}>ChemE-LLM</span>
                <span className={styles.stationNote}>Knowledge engine / RAG</span>
                <span aria-hidden="true">↗</span>
              </Link>
            </li>
            <li>
              <Link href="/research/battery-thermal">
                <span>03</span>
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
