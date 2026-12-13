import { experience } from "@/data/profile";

/** CV-derived research positions. Native details/summary keeps them keyboard
 *  accessible without hover dependency or client-side state. Content lives in
 *  `src/data/profile.ts` (shared content layer). */
export function ExperienceEntries() {
  return (
    <div>
      {experience.map((entry) => (
        <details
          className="field-exp"
          key={entry.index}
          data-reticle-target={entry.annotation}
        >
          <summary className="field-exp__summary">
            <span className="field-mono field-exp__index">{entry.index}</span>
            <span className="field-exp__heading">
              <span className="field-exp__org">{entry.organisation}</span>
              <span className="field-exp__role">{entry.role}</span>
            </span>
            <span className="field-mono field-exp__date">{entry.period}</span>
            <span className="field-exp__toggle" aria-hidden="true">+</span>
          </summary>
          <div className="field-exp__body">
            <p className="field-record__text">{entry.summary}</p>
            <ul className="field-bullets">
              {entry.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <ul className="field-tags">
              {entry.tags.map((tag) => (
                <li className="field-tag" key={tag}>{tag}</li>
              ))}
            </ul>
          </div>
        </details>
      ))}
    </div>
  );
}
