import type { Metadata } from "next";
import Link from "next/link";
import { SectionSync } from "@/components/section-sync";
import { Reveal } from "@/components/ui";
import { DataUnavailable } from "@/components/research/DataUnavailable";
import { LabSpecimen } from "@/components/lab/LabSpecimen";
import { LabDatasets } from "@/components/lab/LabDatasets";
import { site } from "@/data/site";
import { projects } from "@/data/projects";
import { parallmBenchmark } from "@/data/parallm";
import {
  coolingScenarios,
  materials,
  thermalGeometryAnnotations,
  thermalStages,
  unavailableThermalSeries,
} from "@/data/thermal";
import styles from "@/components/lab/lab.module.css";

export const metadata: Metadata = {
  title: "The Lab",
  description:
    "THE LAB experience: a scientific bench by Harshith Bhardwaz Kenkari — specimen inspection and documented datasets only, with explicit unavailable-data states.",
  alternates: { canonical: "/lab" },
};

/** THE LAB — specimen arrival, progressive documented data, exploded
 *  inspection. Real documented datasets only; illustrative geometry is
 *  labelled as such everywhere it appears. */
export default function LabPage() {
  return (
    <div className={styles.page}>
      <SectionSync section="lab" />
      <div className={styles.shell}>
        <header className={styles.masthead}>
          <p className={styles.eyebrow}>THE LAB / SPECIMEN BENCH 03</p>
          <h1 className={styles.title}>The Lab</h1>
          <p className={styles.lede}>
            {site.owner} — {site.discipline}. Every number on this bench is
            transcribed from repository documentation and labelled with its
            provenance. Where no dataset was supplied, the bench says so
            instead of drawing one.
          </p>
        </header>

        <section aria-labelledby="lab-specimen-title">
          <Reveal as="div" className={styles.sectionHead}>
            <span className={styles.sectionIndex}>BENCH 01</span>
            <h2 id="lab-specimen-title">Specimen — thermal cross-section</h2>
          </Reveal>
          <p className={styles.benchNote}>
            {thermalGeometryAnnotations.illustrativeNote} Documented
            annotations: {thermalGeometryAnnotations.slab} ·{" "}
            {thermalGeometryAnnotations.nodes} ·{" "}
            {thermalGeometryAnnotations.spacing} ·{" "}
            {thermalGeometryAnnotations.fourier} ·{" "}
            {thermalGeometryAnnotations.threshold}.
          </p>
          <LabSpecimen />
        </section>

        <section aria-labelledby="lab-data-title">
          <Reveal as="div" className={styles.sectionHead}>
            <span className={styles.sectionIndex}>BENCH 02</span>
            <h2 id="lab-data-title">Documented datasets</h2>
          </Reveal>
          <LabDatasets />
          <p className={styles.benchNote}>
            {parallmBenchmark.statement} Source: {parallmBenchmark.source}.{" "}
            {parallmBenchmark.caveat}
          </p>
        </section>

        <section aria-labelledby="lab-materials-title">
          <Reveal as="div" className={styles.sectionHead}>
            <span className={styles.sectionIndex}>BENCH 03</span>
            <h2 id="lab-materials-title">Materials — documented properties</h2>
          </Reveal>
          <div className={styles.tableWrap}>
            <table className={styles.dataTable}>
              <caption>
                Repository-documented material properties (not measurements
                taken on this site)
              </caption>
              <thead>
                <tr>
                  <th scope="col">Material</th>
                  <th scope="col">Thermal diffusivity</th>
                  <th scope="col">Specific heat</th>
                  <th scope="col">Conductivity</th>
                  <th scope="col">Documented throttle example</th>
                </tr>
              </thead>
              <tbody>
                {materials.map((material) => (
                  <tr key={material.id}>
                    <th scope="row">
                      {material.label} — {material.fullName}
                    </th>
                    <td>
                      {material.diffusivity} {material.diffusivityUnit}
                    </td>
                    <td>
                      {material.specificHeat} {material.specificHeatUnit}
                    </td>
                    <td>
                      {material.conductivity} {material.conductivityUnit}
                    </td>
                    <td>
                      {material.documentedThrottle
                        ? `${material.documentedThrottle.state} at t = ${material.documentedThrottle.onsetSeconds} s, T_core = ${material.documentedThrottle.coreTemperatureC} °C (${material.documentedThrottle.convection}) — documented example output, not experimental data`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={styles.benchNote}>
            Cooling scenarios:{" "}
            {coolingScenarios
              .map((scenario) => `${scenario.label} — ${scenario.value} (${scenario.note})`)
              .join("; ")}
            .
          </p>
        </section>

        <section aria-labelledby="lab-stages-title">
          <Reveal as="div" className={styles.sectionHead}>
            <span className={styles.sectionIndex}>BENCH 04</span>
            <h2 id="lab-stages-title">Thermal model — documented stages</h2>
          </Reveal>
          <ol className={styles.stageList}>
            {thermalStages.map((stage) => (
              <li className={styles.stage} key={stage.id}>
                <span className={styles.stageLabel}>{stage.label}</span>
                <div className={styles.stageBody}>
                  <p className={styles.impl}>{stage.implementation}</p>
                  <p>
                    {stage.purpose} Evidence: {stage.evidence}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="lab-unavailable-title">
          <Reveal as="div" className={styles.sectionHead}>
            <span className={styles.sectionIndex}>BENCH 05</span>
            <h2 id="lab-unavailable-title">Not supplied — not plotted</h2>
          </Reveal>
          <div className={styles.unavailableGrid}>
            {unavailableThermalSeries.map((item) => (
              <DataUnavailable
                key={item.id}
                title={item.title}
                reason={item.reason}
                source="Repository README documents the setup, not the series."
                compact
              />
            ))}
          </div>
          <p className={styles.benchNote}>
            Full research record:{" "}
            <Link href="/research">research index</Link> ·{" "}
            {projects.map((project) => (
              <span key={project.slug}>
                <Link href={`/research/${project.slug}`}>{project.title}</Link>
                {" · "}
              </span>
            ))}
            operated by {site.owner}.
          </p>
        </section>
      </div>
    </div>
  );
}
