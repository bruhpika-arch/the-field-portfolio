import type { Metadata } from "next";
import Link from "next/link";
import { SectionSync } from "@/components/section-sync";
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
import { documentedThermalDatasets } from "@/data/thermal";
import styles from "./editorial.module.css";

export const metadata: Metadata = {
  title: "The Editorial",
  description:
    "THE EDITORIAL experience: a publication-style portfolio by Harshith Bhardwaz Kenkari — Chemical Engineering, Computational Modelling, Applied AI.",
  alternates: { canonical: "/editorial" },
};

const diffusivity = documentedThermalDatasets[0];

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
            <span>HBK FIELD SYSTEM</span>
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
            <a href="#ed-work">The work ↓</a>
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
            <Reveal as="article" className={styles.article} key={project.slug}>
              <div>
                <p className={styles.articleIndex}>
                  {project.index} — {project.station}
                </p>
                <h3 className={styles.articleTitle}>{project.title}</h3>
                <p className={styles.articleSubtitle}>{project.subtitle}</p>
                <p className={styles.articleSummary}>{project.summary}</p>
                <ul className={styles.tags} aria-label="Topics">
                  {project.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>

                <h4 className="field-sr-only">Documented results — {project.title}</h4>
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
                  <summary>Methodology &amp; limitations</summary>
                  <ul className={styles.detailsList}>
                    {project.methodology.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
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
                    Open the inspector ↗
                  </Link>
                  {project.links.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {link.label} ↗
                    </a>
                  ))}
                </p>
              </div>

              {project.slug === "battery-thermal" ? (
                <figure className={styles.figure}>
                  <ThermalChart dataset={diffusivity} height={190} />
                  <figcaption>
                    Figure — thermal diffusivity from documented material
                    properties. {diffusivity.provenance}.
                  </figcaption>
                </figure>
              ) : (
                <figure className={styles.plate}>
                  <span className={styles.plateNumeral} aria-hidden="true">
                    {project.index}
                  </span>
                  <span className={styles.plateStation}>{project.station}</span>
                  <figcaption>
                    Tools: {project.tools.join(", ")}.
                  </figcaption>
                </figure>
              )}
            </Reveal>
          ))}
        </section>

        <section aria-labelledby="ed-record-title">
          <Reveal as="div" className={styles.sectionHead}>
            <span className={styles.sectionNumber}>§2</span>
            <h2 id="ed-record-title">Record &amp; training</h2>
          </Reveal>
          <div className={styles.recordGrid}>
            <Reveal as="div" className={styles.recordBlock}>
              <h3>Biography</h3>
              <p>{biography}</p>
              <p>
                <strong>{education.degree}</strong> — {education.institution},{" "}
                {education.period}, {education.grade}.
              </p>
              <p>{certification}</p>
              <p>
                Research interests: {researchInterests.join(", ")}.
              </p>
            </Reveal>

            <Reveal as="div" className={styles.recordBlock} delay={120}>
              <h3>Research experience</h3>
              {experience.map((entry) => (
                <div className={styles.expEntry} key={entry.index}>
                  <p className={styles.expOrg}>{entry.organisation}</p>
                  <p className={styles.expRole}>
                    {entry.role} · {entry.period}
                  </p>
                  <p>{entry.summary}</p>
                </div>
              ))}
            </Reveal>

            <Reveal as="div" className={styles.recordBlock} delay={180}>
              <h3>Technical capabilities</h3>
              <div className={styles.capGrid}>
                {capabilities.map((group) => (
                  <p className={styles.capGroup} key={group.title}>
                    <strong>{group.title}</strong> — {group.description}{" "}
                    {group.items.join(", ")}.
                  </p>
                ))}
              </div>
            </Reveal>

            <Reveal as="div" className={styles.recordBlock} delay={240}>
              <h3>Tools in the three projects</h3>
              <p>{[...new Set(projects.flatMap((project) => project.tools))].join(", ")}.</p>
              <p className={styles.resultSource}>
                Full provenance for every figure is printed beside each result
                above; the research index holds the complete record.
              </p>
            </Reveal>
          </div>
        </section>

        <footer className={styles.colophon} id="ed-contact">
          <p className={styles.eyebrow}>
            <span>Correspondence</span>
            <span>End of issue 01</span>
          </p>
          <p>{profileStatus} — replies via the contact page or GitHub.</p>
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
