/**
 * Shared profile content — single source of truth for every experience
 * (THE FIELD profile record, THE EDITORIAL, THE TERMINAL, THE LAB, Web CV).
 *
 * Transcribed verbatim from the pre-V4 presentation components
 * (`ProfileDocument`, `ExperienceEntries`, `WebCV`) during the V4 shared
 * content extraction; corrections here propagate to all surfaces.
 * Identity/contact facts stay in `src/data/site.ts`. No publications are
 * listed: none are verified in the owner sources (`docs/RESEARCH_DATA.md`).
 */

export interface CapabilityGroup {
  title: string;
  description: string;
  items: string[];
}

export interface ExperienceEntry {
  index: string;
  organisation: string;
  role: string;
  period: string;
  summary: string;
  points: string[];
  tags: string[];
  annotation: string;
}

export const profileStatus = "Open to collaboration";

/** One-line biography used under the operator name. */
export const biography =
  "Work spans process engineering, electrochemical modelling and applied machine learning.";

export const education = {
  degree: "B.Tech Chemical Engineering",
  institution: "NIT Warangal",
  period: "2024–2028",
  grade: "CGPA 8.37",
} as const;

export const certification = "Anthropic Academy — AI Fluency, 2026.";

export const researchInterests = [
  "Battery ageing",
  "Electrochemical-thermal modelling",
  "Transport phenomena",
  "Computational simulation",
] as const;

export const capabilities: CapabilityGroup[] = [
  {
    title: "PROGRAMMING",
    description:
      "Languages used for scientific scripting, systems work and technical documentation.",
    items: ["Python", "C++", "Dart", "MATLAB", "LaTeX"],
  },
  {
    title: "SCIENTIFIC MODELLING",
    description:
      "Model construction, parameter estimation and process simulation for electrochemical and chemical systems.",
    items: ["PyBaMM", "PyBOP", "DWSIM", "NumPy", "Matplotlib"],
  },
  {
    title: "ML & DATA",
    description:
      "Fine-tuning, retrieval and local inference tooling for applied language-model workflows.",
    items: ["Hugging Face PEFT", "QLoRA", "ChromaDB", "llama.cpp"],
  },
  {
    title: "DEVELOPMENT & SYSTEMS",
    description:
      "Services, interfaces and environments that keep research work reproducible.",
    items: ["FastAPI", "Next.js", "Linux", "Docker", "Git"],
  },
];

/** CV-derived research positions (internships). */
export const experience: ExperienceEntry[] = [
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
