import { site } from "@/data/site";
import {
  capabilities,
  certification,
  education,
  experience,
  researchInterests,
} from "@/data/profile";
import { PrintControl } from "./PrintControl";

/** Condensed, contact-safe CV. No roll number, phone or student email.
 *  Content derives from `src/data/profile.ts` + `site.ts` (shared layer). */
export function WebCV() {
  return (
    <section className="field-cv-print" aria-labelledby="field-cv-title">
      <div className="field-cv-print__head">
        <h2 className="field-cv-print__title" id="field-cv-title">
          WEB CV / PRINT VIEW
        </h2>
        <div className="field-cv-actions">
          <a
            className="field-cv-download"
            href="/cv/harshith-bhardwaz-kenkari-cv.pdf"
            download="Harshith-Bhardwaz-Kenkari-CV.pdf"
          >
            Download PDF
          </a>
          <PrintControl />
        </div>
      </div>

      <div className="field-cv-print__doc">
        <section className="field-cv-section field-cv-section--wide">
          <h3 className="field-cv-section__title">IDENTITY</h3>
          <div className="field-cv-section__body">
            <p>
              <strong>{site.owner}</strong> — {site.discipline}
            </p>
            <p>{site.email}</p>
            <p>{site.github} · {site.linkedin}</p>
          </div>
        </section>

        <section className="field-cv-section">
          <h3 className="field-cv-section__title">EDUCATION</h3>
          <div className="field-cv-section__body">
            <p>
              <strong>{education.degree}</strong>
            </p>
            <p>
              {education.institution} · {education.period} · {education.grade}
            </p>
          </div>
        </section>

        <section className="field-cv-section">
          <h3 className="field-cv-section__title">RESEARCH EXPERIENCE</h3>
          <div className="field-cv-section__body">
            {experience.map((entry) => (
              <p key={entry.index}>
                <strong>{entry.organisation}</strong> — {entry.role} ({entry.period}).{" "}
                {entry.summary}
              </p>
            ))}
          </div>
        </section>

        <section className="field-cv-section">
          <h3 className="field-cv-section__title">TECHNICAL CAPABILITIES</h3>
          <div className="field-cv-section__body">
            {capabilities.map((group) => (
              <p key={group.title}>
                <strong>{group.title}</strong> — {group.items.join(", ")}
              </p>
            ))}
          </div>
        </section>

        <section className="field-cv-section">
          <h3 className="field-cv-section__title">RESEARCH INTERESTS</h3>
          <div className="field-cv-section__body">
            <p>{researchInterests.join(", ")}.</p>
            <p>
              <strong>Certification</strong> — {certification}
            </p>
          </div>
        </section>
      </div>
    </section>
  );
}
