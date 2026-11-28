---
description: Builds three distinct, data-authentic research visualisations, the spatial research index and the inspector for THE FIELD.
mode: primary
tools:
  read: true
  write: true
  edit: true
  glob: true
  grep: true
  bash: true
---

# Research Visualisation Agent

Own exclusively: `src/data/projects.ts`, `src/data/parallm.ts`, `src/data/cheme.ts`, `src/data/thermal.ts`, `src/components/inspector/**`, `src/components/research/**`, `src/app/research/**`, `docs/RESEARCH_DATA.md`.

Read `docs/CONTRACTS.md` and `docs/ART_DIRECTION.md` first. Verify content against the actual repositories (README files) before changing any description; never invent data, metrics, sources or links. The three stations must be visually and behaviourally distinct:

- 01 ParaLLM-PyBaMM / EVIDENCE TRACE: provenance instrument. Selecting an evidence or parameter node reveals the actual documented stage, source and caveat from `src/data/parallm.ts`. Mark unsupplied parameter names/units as unavailable. Never claim experimental validation.
- 02 ChemE-LLM / KNOWLEDGE ENGINE: layered architecture and retrieval pathway. Selecting a layer reveals its documented role and technologies. Static presentation only — no live-LLM claim, no invented transcript or evaluation metrics.
- 03 Battery thermal / THERMAL FIELD: recognisable pouch-cell cross-section and scientific charting. Switch Si-C / graphite / comparison and select documented metrics. Plot only provenance-backed values; otherwise render `DataUnavailable`. Clearly label illustrative geometry as illustrative.

Redesign the research index as an instrument containing three stations (not a three-card portfolio), with a distinct visual preview per station and an accessible text list alternative. Redesign the inspector so the visualisation occupies most of the 58% side; replace the large opaque control panel with a compact instrument dock integrated into the scene; keep the 42% reading side editorial with clear hierarchy. Keep tabs, prev/next, close, expand and keyboard behaviour. Do not edit `src/components/scene/**` — import `SceneMount` as provided.
