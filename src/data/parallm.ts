/**
 * ParaLLM-PyBaMM — research data.
 *
 * Every field below is transcribed from the owner's repository README, the
 * project documentation site, or the owner's CV. Where the supplied sources
 * do not provide a value, an explicit "unavailable" marker is used instead of
 * a plausible-looking invention. No experimental validation is claimed.
 */
import type { ProjectResult, ProjectStage } from "@/types";

export interface EvidenceField {
  label: string;
  value: string;
  status?: "documented" | "unavailable";
}

export interface EvidenceNode {
  id: string;
  label: string;
  kind: "source" | "extraction" | "representation" | "review" | "integration";
  stage: string;
  summary: string;
  detail: string;
  fields: EvidenceField[];
  caveat?: string;
}

export interface EvidenceEdge {
  source: string;
  target: string;
  label: string;
}

export const evidenceNodes: EvidenceNode[] = [
  {
    id: "literature",
    label: "Literature sources",
    kind: "source",
    stage: "Evidence ingestion",
    summary: "Research PDFs and literature evidence are ingested as passages.",
    detail:
      "The workflow begins with research PDFs / literature evidence. Passages are retrieved either by real BM25 retrieval over the full evidence store or, for the reported benchmark, by a probe-based oracle-located path.",
    fields: [
      {
        label: "Source / evidence",
        value: "Supplied research PDFs; benchmark spanned six documents.",
      },
      { label: "Retrieval", value: "BM25 over the full store (or oracle-located benchmark path)." },
      { label: "Evidence unit", value: "Passage with a locator back to its source." },
    ],
    caveat:
      "The published benchmark used supplied evidence windows; it did not exercise end-to-end retrieval.",
  },
  {
    id: "extraction",
    label: "Information extraction",
    kind: "extraction",
    stage: "Extract + provenance",
    summary: "Values are extracted together with their provenance, never in isolation.",
    detail:
      "Each candidate carries its value, unit, verbatim quote, locator and the experimental conditions stated in the source. Deterministic checks prevent silent invention or substitution of values.",
    fields: [
      { label: "Parameter name", value: "Read from the source passage; no public example was supplied.", status: "unavailable" },
      { label: "Unit", value: "Captured from the evidence when stated; no public example was supplied.", status: "unavailable" },
      { label: "Captured fields", value: "Value, unit, verbatim quote, locator, stated experimental conditions." },
      { label: "Guardrail", value: "Deterministic checks never silently invent or substitute values." },
    ],
  },
  {
    id: "representation",
    label: "Parameter representation",
    kind: "representation",
    stage: "Dossier + approved export (V2.2)",
    summary: "Per-parameter dossiers are assembled and gated before export.",
    detail:
      "A dossier holds nine mandatory fields per parameter and is emitted as JSON and Markdown. Only approved dossiers reach the PyBaMM export; with no gate file the export is empty.",
    fields: [
      { label: "Dossier", value: "Nine mandatory fields per parameter (JSON + Markdown)." },
      { label: "Processing stage", value: "Dossier assembly, then human approval gate." },
      { label: "Model mapping", value: "Approved-only PyBaMM export." },
      { label: "Gate behaviour", value: "No gate file means an empty export." },
    ],
  },
  {
    id: "validation",
    label: "Validation & review",
    kind: "review",
    stage: "Validate / applicability / calibration",
    summary: "Candidates are checked, scored against a target cell and reviewed by a human.",
    detail:
      "Candidate validation is followed by an auditable, hand-set applicability rubric (V2.1) that scores candidates against a target cell specification, classifies and resolves same-source and cross-source conflicts, and records which rules fired. There are no learned weights. Observability-based fit / fix / measure decisions (V2.3) use recorded sensitivity artifacts.",
    fields: [
      { label: "Supporting explanation", value: "Hand-set rubric; fired rules are recorded for audit." },
      { label: "Conflict classes", value: "Same-source and cross-source." },
      { label: "Decision inputs", value: "Recorded P2 sensitivity / FIM / Sobol artifacts." },
      { label: "Weighting", value: "No learned weights." },
    ],
    caveat: "An optimization result is never proof of identifiability.",
  },
  {
    id: "integration",
    label: "Model integration",
    kind: "integration",
    stage: "Synthetic validation (V2.4)",
    summary: "The approved workflow is exercised against deliberately mismatched synthetic data.",
    detail:
      "A synthetic end-to-end validation stage tests the workflow on deliberately mismatched synthetic data. V2.5 was formally closed (2026-12-13) with its exit criterion unmet, and the closed loop (V2.6) remains hard-gated on that criterion and has NOT started.",
    fields: [
      { label: "Processing stage", value: "Synthetic end-to-end validation; simulation / export commands." },
      { label: "Model mapping", value: "Approved-only PyBaMM parameter export." },
      { label: "Closed loop (V2.6)", value: "Gated on V2.1–V2.4; not started.", status: "unavailable" },
    ],
    caveat: "Synthetic recovery is never experimental validation. No experimental validation is claimed.",
  },
];

export const evidenceEdges: EvidenceEdge[] = [
  { source: "literature", target: "extraction", label: "passages with locators" },
  { source: "extraction", target: "validation", label: "provenance-bearing candidates" },
  { source: "validation", target: "representation", label: "validated candidates for dossier" },
  { source: "representation", target: "validation", label: "human approval gate" },
  { source: "representation", target: "integration", label: "approved parameters" },
  { source: "integration", target: "validation", label: "observability feedback" },
];

/** Documented workflow stages: released prototype plus in-progress v0.2 stages. */
export const parallmStages: ProjectStage[] = [
  {
    id: "ingest",
    label: "01 / Evidence ingestion",
    purpose: "Research PDFs and literature evidence are ingested and passages are retrieved.",
    implementation: "Real BM25 retrieval over the full store, or a probe-based oracle-located path.",
    technologies: ["BM25", "PDF evidence store"],
    caveat: "The published benchmark used supplied evidence windows, not end-to-end retrieval.",
  },
  {
    id: "extract",
    label: "02 / Extract + provenance",
    purpose: "Capture each value with unit, verbatim quote, locator and stated experimental conditions.",
    implementation: "Deterministic checks never silently invent or substitute values.",
    caveat: "No experimental validation is claimed.",
  },
  {
    id: "validate",
    label: "03 / Validate candidates",
    purpose: "Validate candidates before they enter applicability assessment.",
    implementation: "Deterministic decision paths; the LLM is an evidence interpreter, not an oracle for constants.",
  },
  {
    id: "applicability",
    label: "04 / Applicability & conflicts (V2.1)",
    purpose: "Score candidates against a target cell specification and resolve conflicts.",
    implementation:
      "Auditable hand-set rubric; same-source and cross-source conflict classification and resolution; fired rules are recorded.",
    technologies: ["hand-set rubric", "no learned weights"],
    caveat: "Documented for the in-progress v0.2 line, not as a released validation result.",
  },
  {
    id: "dossier",
    label: "05 / Dossier + approval gate (V2.2)",
    purpose: "Assemble a per-parameter dossier and require human approval before export.",
    implementation: "Nine mandatory fields per parameter; JSON + Markdown; approved-only PyBaMM export.",
    caveat: "With no gate file the export is empty.",
  },
  {
    id: "calibrate",
    label: "06 / CALIBRATE · FIX · MEASURE (V2.3)",
    purpose: "Decide per-parameter fit / fix / measure actions from recorded observability artifacts.",
    implementation: "Identifiability signals from recorded P2 sensitivity, FIM and Sobol artifacts.",
    caveat: "An optimization result is never proof of identifiability.",
  },
  {
    id: "synthetic",
    label: "07 / Synthetic validation (V2.4)",
    purpose: "Exercise the end-to-end workflow on deliberately mismatched synthetic data.",
    caveat: "Synthetic recovery is never experimental validation.",
  },
  {
    id: "closed-loop",
    label: "08 / Closed loop (V2.6) — not started",
    purpose: "A documented future stage. V2.5 was formally closed (2026-12-13) with its exit criterion unmet; V2.6 stays hard-gated on that criterion.",
    caveat: "This stage has NOT started and is not presented as implemented.",
  },
];

export const parallmBenchmark: ProjectResult = {
  statement:
    "In a 37-item benchmark across six documents (three runs), the oracle-located LLM arm achieved 0.946 ± 0.022 value-extraction and 0.928 ± 0.026 provenance accuracy (all-37 aggregate).",
  source: "Repository BENCHMARK_RESULTS (v3, oracle-located vs real BM25)",
  caveat:
    "The oracle supplied ±260-character probe windows centred on the answer — not end-to-end retrieval, and this score must not be read as real-retrieval performance. The real-BM25 LLM arm in the same benchmark scored far lower (value extraction 0.573 ± 0.037). No experimental validation is claimed.",
};

/** Prototype status and the documented role of the language model. */
export const parallmStatus = {
  release: "v0.1.0-beta.1 (published wheel)",
  inProgress: "v0.2.0b1 current upstream; v0.3 milestones integrated",
  llmRole: "Evidence interpreter and workflow orchestrator",
  numericPaths: "All numeric decision paths are deterministic",
  closedLoop: "V2.6 closed loop — not started (hard-gated on V2.5 exit criterion, unmet)",
  validation: "No experimental validation is claimed",
} as const;

/** Command groups exactly as documented in the repository. No inferred subcommands. */
export const parallmCli: string[] = [
  "init / status / project / doctor",
  "extract",
  "validate",
  "evidence list / inspect / report",
  "explain",
  "assemble",
  "calibrate report / synthetic",
  "export",
  "simulate",
];
