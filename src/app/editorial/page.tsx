import type { Metadata } from "next";
import Link from "next/link";
import { SectionSync } from "@/components/section-sync";
import { PrintControl } from "@/components/profile/PrintControl";
import { IrisReveal, KineticText, Reveal } from "@/components/ui";
import { ThermalChart } from "@/components/research/ThermalChart";
import { site } from "@/data/site";
import { projects } from "@/data/projects";
import {
  biography,
  capabilities,
  certification,
  education,
  experience,
  profileStatus,
  researchInterests,
} from "@/data/profile";
import {
  documentedThermalDatasets,
  type ThermalBarDataset,
} from "@/data/thermal";
import type { Project } from "@/types";
import styles from "./editorial.module.css";

export const metadata: Metadata = {
  title: "The Editorial",
  description:
    "THE EDITORIAL experience: a publication-style portfolio by Harshith Bhardwaz Kenkari — Chemical Engineering, Computational Modelling, Applied AI.",
  alternates: { canonical: "/editorial" },
};

const foundDiffusivity = documentedThermalDatasets.find(
  (dataset) => dataset.id === "diffusivity",
);
if (!foundDiffusivity) {
  throw new Error("Documented diffusivity dataset is missing");
}
const diffusivity: ThermalBarDataset = foundDiffusivity;

/**
 * Closing status line, derived only from existing project data: the
 * provenance status plus the last caveat found in `results` (scanning in
 * reverse, so the most recent documented caveat closes the piece); if no
 * result carries a caveat, the final limitation is used instead. No future
 * work is asserted here.
 */
function closingStatus(project: Project): string {
  const caveat = [...project.results]
    .reverse()
    .find((result) => result.caveat)?.caveat;
  const fragment =
    caveat ?? project.limitations[project.limitations.length - 1];
  return fragment
    ? `Status — ${project.dataProvenance.status}. ${fragment}`
    : `Status — ${project.dataProvenance.status}.`;
}

/** THE EDITORIAL — masked typographic arrival, clipped geometric plates,
 *  publication-style project expansion. All content from the shared data
 *  layer (`site`, `projects`, `profile`, `thermal`). */
export default function EditorialPage() {
  return (
    <div className={styles.page}>
      <SectionSync section="editorial" />
      <div className={styles.shell}>
        <header className={styles.masthead}>
          <p className={styles.eyebrow}>
            <span>THE EDITORIAL / ISSUE 01</span>
            <span className={styles.eyebrowEnd}>HBK FIELD SYSTEM</span>
          </p>
          <IrisReveal as="h1" blade={2} className={styles.title}>
            <KineticText as="span" text={site.owner} reveal delay={120} />
          </IrisReveal>
          <p className={styles.standfirst}>
            {site.discipline}. {site.introduction}
          </p>
          <p className={styles.metaRow}>
            <span>{education.degree}</span>
            <span>
              {education.institution} · {education.period} · {education.grade}
            </span>
            <span>{profileStatus}</span>
          </p>
          <nav className={styles.contents} aria-label="Editorial contents">
            {projects.map((project) => (
              <a key={project.slug} href={`#${project.slug}`}>
                {project.index} {project.title} ↓
              </a>
            ))}
            <a href="#ed-record">Record &amp; training ↓</a>
            <a href="#ed-contact">Correspondence ↓</a>
          </nav>
        </header>

        <section aria-labelledby="ed-work-title">
          <Reveal as="div" className={styles.sectionHead}>
            <span className={styles.sectionNumber}>§1</span>
            <h2 id="ed-work-title">The work</h2>
          </Reveal>

          {projects.map((project) => (
            <Reveal
              as="article"
              id={project.slug}
              className={styles.article}
              key={project.slug}
            >
              <div className={styles.articleIntro}>
                <p className={styles.articleIndex}>
                  {project.index} — {project.station}
                </p>
                <h3 className={styles.articleTitle}>{project.title}</h3>
                <p className={styles.articleSubtitle}>{project.subtitle}</p>
                <p className="field-sr-only">Problem — {project.title}</p>
                <p className={styles.problemStandfirst}>{project.overview[0]}</p>
                <p className={styles.articleSummary}>{project.summary}</p>
                <ul className={styles.tags} aria-label="Topics">
                  {project.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              </div>

              {project.slug === "battery-thermal" ? (
                <figure className={styles.figure}>
                  <ThermalChart dataset={diffusivity} height={190} />
                  <figcaption>
                    Fig. {project.index} — Thermal diffusivity from documented
                    material properties.
                  </figcaption>
                </figure>
              ) : (
                <div
                  className={styles.plate}
                  role="group"
                  aria-label={`Plate ${project.index} — ${project.station}`}
                >
                  <span className={styles.plateNumeral} aria-hidden="true">
                    {project.index}
                  </span>
                  <span className={styles.plateStation}>{project.station}</span>
                  <p className={styles.plateTools}>
                    Tools: {project.tools.join(", ")}.
                  </p>
                </div>
              )}

              <div className={styles.articleBody}>
                <h4 className={styles.resultsKicker}>
                  Documented results
                  <span className="field-sr-only"> — {project.title}</span>
                </h4>
                <ul className={styles.results}>
                  {project.results.map((result, index) => (
                    <li key={index}>
                      <p className={styles.resultStatement}>{result.statement}</p>
                      <p className={styles.resultSource}>
                        Source: {result.source}
                        {result.caveat ? ` · ${result.caveat}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>

                <details className={styles.details}>
                  <summary>
                    Approach
                    <span className="field-sr-only"> — {project.title}</span>
                  </summary>
                  <ul className={styles.detailsList}>
                    {project.methodology.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <ol className={styles.stageList}>
                    {project.stages.map((stage) => (
                      <li key={stage.id}>
                        <strong>{stage.label}</strong> {stage.purpose}
                        {stage.implementation ? ` ${stage.implementation}` : ""}
                      </li>
                    ))}
                  </ol>
                </details>

                <details className={styles.details}>
                  <summary>
                    Limitations &amp; provenance
                    <span className="field-sr-only"> — {project.title}</span>
                  </summary>
                  <ul className={styles.detailsList}>
                    {project.limitations.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <p className={styles.resultSource}>
                    Provenance: {project.dataProvenance.note}
                  </p>
                </details>

                <p className={styles.articleLinks}>
                  <Link href={`/research/${project.slug}`}>
                    Open the inspector
                    <span className="field-sr-only"> — {project.title}</span> ↗
                  </Link>
                  {project.links.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {link.label}
                      <span className="field-sr-only"> — {project.title}</span> ↗
                    </a>
                  ))}
                </p>

                <p className={styles.articleStatus}>
                  <span className="field-sr-only">{project.title}: </span>
                  {closingStatus(project)}
                </p>
              </div>
            </Reveal>
          ))}
        </section>

        <section
          aria-labelledby="ed-record-title"
          className={styles.recordSection}
          id="ed-record"
        >
          <Reveal as="div" className={styles.sectionHead}>
            <span className={styles.sectionNumber}>§2</span>
            <h2 id="ed-record-title">Record &amp; training</h2>
          </Reveal>
          <div className={styles.recordGrid}>
            <Reveal as="div" className={styles.recordBlock}>
              <h3>Biography</h3>
              <p>{biography}</p>
              <p>{certification}</p>
              <p>
                Research interests: {researchInterests.join(", ")}.
              </p>
            </Reveal>

            <Reveal as="div" className={styles.recordBlock} delay={120}>
              <h3>Research experience</h3>
              {experience.map((entry) => (
                <div className={styles.expEntry} key={entry.index}>
                  <h4 className={styles.expOrg}>{entry.organisation}</h4>
                  <p className={styles.expRole}>
                    {entry.role} · {entry.period}
                  </p>
                  <p>{entry.summary}</p>
                  <ul className={styles.expPoints}>
                    {entry.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                  <p className={styles.expTags}>{entry.tags.join(" · ")}</p>
                </div>
              ))}
            </Reveal>

            <Reveal as="div" className={styles.recordBlock} delay={180}>
              <h3>Technical capabilities</h3>
              <div className={styles.capGrid}>
                {capabilities.map((group) => (
                  <div className={styles.capGroup} key={group.title}>
                    <h4 className={styles.capTitle}>{group.title}</h4>
                    <p>
                      {group.description} {group.items.join(", ")}.
                    </p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        <footer className={styles.colophon} id="ed-contact">
          <div className={styles.eyebrow}>
            <h2 className={styles.colophonTitle}>Correspondence</h2>
            <span className={styles.eyebrowEnd}>End of issue 01</span>
          </div>
          <p>{profileStatus} — replies via the contact page or GitHub.</p>
          <div className={styles.printControlRow}>
            <PrintControl label="Print / Save as PDF" />
          </div>
          <p className={styles.colophonLinks}>
            <a href={`mailto:${site.email}`}>{site.email}</a>
            <Link href="/contact">Open channel ↗</Link>
            <a href={site.github} target="_blank" rel="noreferrer">
              GitHub ↗
            </a>
            <a href={site.linkedin} target="_blank" rel="noreferrer">
              LinkedIn ↗
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
}
