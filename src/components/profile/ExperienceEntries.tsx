interface ExperienceEntry {
  index: string;
  organisation: string;
  role: string;
  period: string;
  summary: string;
  points: string[];
  tags: string[];
  annotation: string;
}

/** CV-derived research positions. Native details/summary keeps them keyboard
 *  accessible without hover dependency or client-side state. */
const experience: ExperienceEntry[] = [
  {
    index: "01",
    organisation: "RINL — Rashtriya Ispat Nigam Limited",
    role: "Research Intern, CO & CCP Department · Vizag Steel Plant",
    period: "MAY 2026 — JUN 2026",
    summary:
      "Work centred on coke oven gas cleaning and by-product recovery at an integrated steel plant.",
    points: [
      "Analysed process flow diagrams (PFDs) and control-room parameters across Coke Dry Cooling, Coke Sorting and Benzol/Tar Distillation plants.",
      "Prepared a case study report on tar removal and by-product recovery.",
    ],
    tags: ["COKE OVEN GAS", "BY-PRODUCT RECOVERY", "PFD ANALYSIS", "PROCESS CONTROL"],
    annotation: "RINL / COKE OVEN GAS & BY-PRODUCT RECOVERY",
  },
  {
    index: "02",
    organisation: "MNIT Jaipur",
    role: "Research Intern, Space Radiation Shielding",
    period: "JUN 2025 — JUL 2025",
    summary:
      "Investigated galactic cosmic ray shielding performance through NASA OLTARIS simulations.",
    points: [
      "Ran OLTARIS GCR simulations across three space environments.",
      "Compared aluminium and water shielding for dose reduction.",
      "Produced Python/Matplotlib visualisations of the simulation output.",
      "The study indicated hydrogen-rich materials are superior for long-duration missions.",
    ],
    tags: ["OLTARIS", "GCR", "SHIELDING", "PYTHON", "MATPLOTLIB"],
    annotation: "MNIT / SPACE RADIATION SHIELDING",
  },
];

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
