/**
 * Station-ordered research projects.
 *
 * Every claim is traceable to the owner's CV or to a repository README /
 * documentation site listed under `links`. See docs/RESEARCH_DATA.md.
 */
import type { Project, ProjectSlug } from "@/types";
import { parallmBenchmark, parallmStages } from "@/data/parallm";
import { chunkDiscrepancy, engineStages, engineStatus, quantizations } from "@/data/cheme";
import { materials, thermalStages } from "@/data/thermal";

export const projects: Project[] = [
  {
    slug: "parallm-pybamm",
    index: "01",
    station: "EVIDENCE TRACE",
    title: "ParaLLM-PyBaMM",
    subtitle: "Evidence-grounded parameterisation for lithium-ion battery models",
    summary:
      "Provenance-grounded parameter assembly for PyBaMM. A research prototype in which language-model assistance is confined to interpreting evidence and orchestrating a workflow whose numeric decision paths are deterministic.",
    tags: ["PyBaMM", "provenance", "parameterisation", "LLM workflow", "research prototype"],
    overview: [
      "The repository README names the system PARALLM: “Provenance-grounded parameter assembly for PyBaMM”. The documented display title for this station is ParaLLM-PyBaMM.",
      "Research prototype v0.1.0-beta.1 is the published release; upstream HEAD is v0.2.0b1 with v0.3 milestones integrated. The LLM is an evidence interpreter and workflow orchestrator, never an oracle for electrochemical constants.",
      "No experimental validation is claimed. Results are reported from the owner's CV and repository documentation only.",
    ],
    methodology: [
      "Evidence ingestion retrieves literature passages by real BM25 retrieval over the full store, or via a probe-based oracle-located path used in the reported benchmark.",
      "Extraction records value, unit, verbatim quote, locator and stated experimental conditions. Deterministic checks never silently invent or substitute values.",
      "An auditable hand-set rubric (V2.1) scores candidates against a target cell specification and resolves same-source and cross-source conflicts, recording which rules fired; there are no learned weights.",
      "A nine-field per-parameter dossier and human approval gate (V2.2) precede approved-only PyBaMM export; with no gate file the export is empty.",
      "Observability-based CALIBRATE / FIX / MEASURE (V2.3) uses recorded P2 sensitivity, FIM and Sobol artifacts; V2.4 tests the workflow on deliberately mismatched synthetic data.",
    ],
    tools: [
      "PyBaMM",
      "BM25 retrieval",
      "JSON / Markdown dossiers",
      "P2 sensitivity / FIM / Sobol artifacts",
      "synthetic end-to-end validation",
    ],
    stages: parallmStages,
    results: [
      parallmBenchmark,
      {
        statement:
          "Published release v0.1.0-beta.1; upstream HEAD is v0.2.0b1 with v0.3 milestones integrated. V2.5 was formally closed (2026-12-13) with its exit criterion unmet.",
        source: "Repository documentation",
        caveat: "V2.6 closed loop is hard-gated on the unmet V2.5 exit criterion and has NOT started.",
      },
    ],
    links: [
      { label: "Repository", href: "https://github.com/bruhpika/ParaLLM-PyBaMM", kind: "repo" },
      { label: "Documentation / demo", href: "https://bruhpika.github.io/ParaLLM-PyBaMM/", kind: "demo" },
    ],
    visualizer: "evidence-network",
    dataProvenance: {
      status: "documented",
      note: "README, documentation site and CV. No experimental validation is claimed. The benchmark used supplied evidence windows rather than end-to-end retrieval.",
      sourceUrl: "https://github.com/bruhpika/ParaLLM-PyBaMM",
    },
    limitations: [
      "No experimental validation is claimed.",
      "The 37-item benchmark used supplied evidence windows, not end-to-end retrieval.",
      "An optimization result is never proof of identifiability; synthetic recovery is never experimental validation.",
      "Closed loop V2.6 is hard-gated on the unmet V2.5 exit criterion (V2.5 formally closed 2026-12-13) and has NOT started.",
      "No public example parameter name or unit was supplied, so none is displayed.",
    ],
  },
  {
    slug: "cheme-llm",
    index: "02",
    station: "KNOWLEDGE ENGINE",
    title: "ChemE-LLM",
    subtitle: "Domain-specific AI assistant using retrieval-augmented generation and QLoRA",
    summary:
      "An open-source AI assistant for chemical engineering simulation environments, currently DWSIM and MATLAB, built around a parsed knowledge base, RAG and a QLoRA-tuned Phi-3-mini model.",
    tags: ["RAG", "QLoRA", "Phi-3-mini", "ChromaDB", "chemical engineering"],
    overview: [
      "The repository README describes ChemE-LLM as an enterprise-grade open-source AI assistant for chemical engineering simulation environments, currently DWSIM and MATLAB.",
      "Documented status is Phase 5 complete. Data ingestion runs in two tracks (PDF/HTML and media/video), followed by agentic parsing, knowledge-base synthesis, fine-tuning / RAG and a FastAPI + Next.js presentation layer.",
      "This portfolio site is a static presentation of the work; it does not connect to a live LLM.",
    ],
    methodology: [
      "Track A ingests PDFs and HTML; Track B ingests media and video.",
      "Automated parsing and entity extraction use a Blackboard architectural pattern with autonomous agents and a key-cycler for API rate limits.",
      "Knowledge-base synthesis deduplicates, validates schemas and resolves conflicts, emitting structured JSON chunks.",
      "SFT uses roughly 5,300 synthetic QA pairs; QLoRA fine-tunes Phi-3-mini; ChromaDB vectorization uses all-MiniLM-L6-v2.",
      "A FastAPI backend and Next.js frontend form the presentation / API layer.",
    ],
    tools: ["Phi-3-mini", "QLoRA", "SFT", "ChromaDB", "all-MiniLM-L6-v2", "FastAPI", "Next.js"],
    stages: engineStages,
    results: [
      {
        statement: "763 validated chunks are published in the README badge: DWSIM 296 and MATLAB 461+.",
        source: "Repository README badge / CV",
        caveat: `${chunkDiscrepancy.otherReadmeFigure} is stated elsewhere in the README; ${chunkDiscrepancy.note}`,
      },
      {
        statement: `GGUF quantizations published on Hugging Face: ${quantizations.map((q) => `${q.label} ${q.size}`).join(", ")}. The models are usable with Ollama.`,
        source: "Repository README / Hugging Face collection",
      },
      {
        statement: `${engineStatus} is the documented project status.`,
        source: "Repository README",
      },
    ],
    links: [
      { label: "Repository", href: "https://github.com/bruhpika/ChemEng_finetuning", kind: "repo" },
      {
        label: "GGUF models",
        href: "https://huggingface.co/bruhpika/cheme-phi3-GGUF",
        kind: "model",
      },
    ],
    visualizer: "knowledge-engine",
    dataProvenance: {
      status: "documented",
      note: "README and CV. The README contains both 763 validated chunks and 774 Domain Chunks; the discrepancy is documented, not resolved. No recorded query example was supplied.",
      sourceUrl: "https://github.com/bruhpika/ChemEng_finetuning",
    },
    limitations: [
      "The README states both 763 validated chunks and 774 Domain Chunks; no resolution is asserted.",
      "No recorded query example was supplied, so a placeholder is shown instead of an invented transcript.",
      "This site does not connect to a live LLM.",
    ],
  },
  {
    slug: "battery-thermal",
    index: "03",
    station: "THERMAL FIELD",
    title: "Battery thermal modelling",
    subtitle: "Comparative modelling involving Si-C and graphite",
    summary:
      "An NTGK multiscale thermal framework coupled with an explicit finite-difference method, comparing Si-C and graphite through an 8 mm pouch-cell slab under two convection scenarios.",
    tags: ["NTGK", "EFDM", "thermal modelling", "Si-C", "graphite", "pouch cell"],
    overview: [
      "The repository README describes an NTGK (Newman–Tiedemann–Gu–Kim) multiscale thermal framework coupled with the Explicit Finite Difference Method (EFDM).",
      "The model resolves 1D transverse conduction through an 8 mm pouch cell slab, with volumetric heating (ohmic + irreversible + entropic) and convective boundary cooling.",
      `Documented material properties: Si-C diffusivity ≈ ${materials[0].diffusivity}×10⁻⁶ m²/s, specific heat ${materials[0].specificHeat} J/(kg·K), conductivity ${materials[0].conductivity} W/(m·K); graphite diffusivity ≈ ${materials[1].diffusivity}×10⁻⁶ m²/s, specific heat ${materials[1].specificHeat} J/(kg·K), conductivity ${materials[1].conductivity} W/(m·K).`,
    ],
    methodology: thermalStages.map((stage) => `${stage.label}: ${stage.purpose} ${stage.implementation ?? ""}`.trim()),
    tools: ["NTGK", "Explicit Finite Difference Method", "console model", "Apache ECharts (presentation)"],
    stages: thermalStages,
    results: [
      {
        statement: `Repository-documented example console output (not experimental data): ${materials[0].label} at ${materials[0].documentedThrottle?.convection}, throttle ON at t = ${materials[0].documentedThrottle?.onsetSeconds} s, T_core = ${materials[0].documentedThrottle?.coreTemperatureC} °C; ${materials[1].label} at ${materials[1].documentedThrottle?.convection}, throttle ON at t = ${materials[1].documentedThrottle?.onsetSeconds} s, T_core = ${materials[1].documentedThrottle?.coreTemperatureC} °C.`,
        source: "Repository README — documented example output",
        caveat: "Illustrative console output from the repository, not experimental measurements.",
      },
      {
        statement:
          `${materials[0].label} and ${materials[1].label} conductivities are ${materials[0].conductivity} and ${materials[1].conductivity} W/(m·K) respectively; the documented throttle threshold is 45 °C.`,
        source: "Repository README — documented material properties and threshold",
      },
    ],
    links: [
      {
        label: "Repository",
        href: "https://github.com/bruhpika/Thermal_throttling_comparison",
        kind: "repo",
      },
    ],
    visualizer: "thermal-field",
    dataProvenance: {
      status: "documented",
      note: "Material properties, numerical setup and example console output are documented in the repository README. No temperature-vs-time or spatial-field dataset was supplied; those views are labelled unavailable. The README DOI is a placeholder and is omitted.",
      sourceUrl: "https://github.com/bruhpika/Thermal_throttling_comparison",
    },
    limitations: [
      "Console values are repository-documented example output, not experimental measurements.",
      "No temperature-versus-time dataset was supplied; no curve is drawn.",
      "No spatial temperature-field dataset was supplied; no heat map is drawn.",
      "No throttle-onset time is published for the h ≥ 6.0 W/(m²·K) scenario.",
      "The README DOI is a placeholder and is omitted rather than presented as a citation.",
      "The related, ongoing Battery Aging Simulation (Jul 2026–present) is a separate project and is not conflated with this route.",
    ],
  },
];

export function getProject(slug: ProjectSlug): Project {
  const project = projects.find((item) => item.slug === slug);
  if (!project) throw new Error(`Unknown project slug: ${slug}`);
  return project;
}

export const projectSlugs: ProjectSlug[] = projects.map((project) => project.slug);

export function isProjectSlug(value: string): value is ProjectSlug {
  return (projectSlugs as readonly string[]).includes(value);
}
