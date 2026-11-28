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
    label: "04 / Model fine-tuning & RAG",
    purpose: "Supervised fine-tuning and retrieval augmentation adapt a small open model to the corpus.",
    implementation:
      "SFT with synthetic QA generation (~5,300 pairs); QLoRA fine-tuning of Phi-3-mini; vectorization in ChromaDB with all-MiniLM-L6-v2.",
    technologies: ["SFT", "synthetic QA", "QLoRA", "Phi-3-mini", "ChromaDB", "all-MiniLM-L6-v2"],
    evidence: "Repository README architecture description.",
  },
  {
    id: "presentation",
    label: "05 / Presentation & API",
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
