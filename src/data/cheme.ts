/**
 * ChemE-LLM — research data.
 *
 * Sourced from the repository README and the owner's CV. The repository
 * README contains two different chunk counts; both are recorded here and the
 * discrepancy is deliberately left unresolved rather than reconciled by guesswork.
 */
import type { ProjectStage } from "@/types";

export const engineStatus = "Phase 5 complete";

export const engineStages: ProjectStage[] = [
  {
    id: "ingestion",
    label: "01 / Data ingestion",
    purpose: "Two tracks feed the pipeline: Track A (PDFs / HTML) and Track B (media / video).",
    implementation: "Document and media sources are collected for downstream parsing.",
    technologies: ["PDF", "HTML", "media / video"],
    evidence: "Repository README architecture description.",
  },
  {
    id: "parsing",
    label: "02 / Parsing & entity extraction",
    purpose: "Automated parsing and entity extraction turn raw sources into structured material.",
    implementation:
      "Blackboard architectural pattern with autonomous agents; a key-cycler handles API rate limits.",
    technologies: ["Blackboard pattern", "autonomous agents", "key-cycler"],
    evidence: "Repository README architecture description.",
  },
  {
    id: "synthesis",
    label: "03 / Knowledge base synthesis",
    purpose: "Deduplication, schema validation and conflict resolution produce structured JSON chunks.",
    implementation: "Output is structured JSON chunks consumed by retrieval.",
    technologies: ["deduplication", "schema validation", "conflict resolution", "JSON chunks"],
    evidence:
      "README badge: 763 validated chunks — DWSIM 296, MATLAB 461+. The CV reports 763 validated chunks.",
    caveat:
      "The README quickstart elsewhere states '774 Domain Chunks'. The two figures are not reconciled here; no resolution is claimed.",
  },
  {
    id: "finetune",
    label: "04 / Offline fine-tuning (SFT + QLoRA)",
    purpose:
      "Offline supervised fine-tuning adapts a small open model to the corpus before any query is served. This is a build-time stage, not part of the query-time path.",
    implementation:
      "SFT with synthetic QA generation (~5,300 pairs); QLoRA fine-tuning of Phi-3-mini. Runs offline at build time.",
    technologies: ["SFT", "synthetic QA", "QLoRA", "Phi-3-mini"],
    evidence: "Repository README architecture description.",
  },
  {
    id: "indexing",
    label: "05 / Indexing & retrieval store",
    purpose:
      "Build-time indexing vectorizes the structured chunks into the retrieval store that query-time retrieval later searches. Indexing builds the store; retrieval runs at query time.",
    implementation: "Vectorization in ChromaDB with all-MiniLM-L6-v2 embeddings.",
    technologies: ["ChromaDB", "all-MiniLM-L6-v2", "vector index"],
    evidence: "Repository README architecture description.",
  },
  {
    id: "presentation",
    label: "06 / Presentation & API",
    purpose: "A backend API and web frontend expose the assistant.",
    implementation: "FastAPI backend and Next.js frontend.",
    technologies: ["FastAPI", "Next.js"],
    evidence: "Repository README architecture description.",
    caveat: "This portfolio site does not connect to a live LLM.",
  },
];

export interface Quantization {
  label: string;
  size: string;
  source: string;
}

/** Published GGUF builds; sizes as stated in the repository / Hugging Face collection. */
export const quantizations: Quantization[] = [
  { label: "Q4_K_M", size: "2.40 GB", source: "README / Hugging Face collection" },
  { label: "Q5_K_M", size: "2.76 GB", source: "README / Hugging Face collection" },
  { label: "Q8_0", size: "4.06 GB", source: "README / Hugging Face collection" },
  { label: "F16", size: "7.64 GB", source: "README / Hugging Face collection" },
];

export const engineQueryPlaceholder = {
  status: "unavailable" as const,
  note: "No recorded query example was supplied, so none is shown. This site does not connect to a live LLM.",
};

export const chunkDiscrepancy = {
  published: "763 validated chunks (DWSIM 296, MATLAB 461+)",
  otherReadmeFigure: "774 Domain Chunks",
  note: "Both figures appear in the repository README. No resolution is asserted.",
};
