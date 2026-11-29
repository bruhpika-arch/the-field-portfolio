# RESEARCH DATA — sources and integrity notes

This file is the audit trail for everything rendered by the research routes. No result, metric, dataset,
query transcript or link in the interface is invented. Where a source does not supply a value, the UI
renders an explicit **unavailable** state.

## Source ledger

| Station | Source | Used for |
|---|---|---|
| 01 EVIDENCE TRACE / ParaLLM-PyBaMM | `https://github.com/bruhpika/ParaLLM-PyBaMM` (README) | Workflow stages, CLI commands, role of the LLM, deterministic decision paths, caveats, licence |
| 01 | `https://bruhpika.github.io/ParaLLM-PyBaMM/` | Project documentation / demo link |
| 01 | Owner's CV | Benchmark figures and their evaluation caveat |
| 02 KNOWLEDGE ENGINE / ChemE-LLM | `https://github.com/bruhpika/ChemEng_finetuning` (README) | Architecture stages, chunk counts, SFT/QLoRA/RAG stack, Phase 5 status, quickstart figure |
| 02 | `https://huggingface.co/bruhpika/cheme-phi3-GGUF` | Published GGUF builds and sizes |
| 02 | Owner's CV | 763 validated chunks figure |
| 03 THERMAL FIELD / Battery thermal modelling | `https://github.com/bruhpika/Thermal_throttling_comparison` (README) | Material properties, numerical setup, heat load, cooling scenarios, throttle threshold and example console output |
| 03 | Owner's CV | Related, ongoing battery-aging project (kept separate) |

## 01 — ParaLLM-PyBaMM

- Repository README names the system **PARALLM: "Provenance-grounded parameter assembly for PyBaMM"**.
  The station display title is **ParaLLM-PyBaMM** and the subtitle is
  "Evidence-grounded parameterisation for lithium-ion battery models".
- Released prototype: **v0.1.0-beta.1**; **v0.2 in progress**. MIT licence.
- The LLM is an **evidence interpreter and workflow orchestrator**, never an oracle for electrochemical
  constants. All numeric decision paths are deterministic.
- Documented workflow: ingestion (real BM25 retrieval over the full store, or probe-based oracle-located
  path) → extraction with value, unit, verbatim quote, locator and stated experimental conditions →
  candidate validation → V2.1 applicability/conflict assembly (auditable hand-set rubric, fired rules
  recorded, no learned weights) → V2.2 nine-field dossier and human approval gate with approved-only
  PyBaMM export (no gate file ⇒ empty export) → V2.3 CALIBRATE/FIX/MEASURE from recorded P2
  sensitivity/FIM/Sobol artifacts → V2.4 synthetic end-to-end validation on deliberately mismatched data.
- **V2.6 closed loop has NOT started** and is gated on V2.1–V2.4. It is labelled as not started.
- Benchmark, reproduced verbatim in substance with its caveat:
  "In a 37-item benchmark across six documents (three runs), the oracle-located LLM arm achieved 94.6%
  value-extraction and 92.8% provenance accuracy; evaluation used supplied evidence windows rather than
  end-to-end retrieval." Source: **CV / repository documentation**.
- **No experimental validation is claimed.** An optimization result is never proof of identifiability;
  synthetic recovery is never experimental validation.
- No public example parameter name or unit was supplied. The evidence-network information panel marks
  those fields **Unavailable** instead of showing illustrative values.

## 02 — ChemE-LLM

- Repository README: enterprise-grade open-source assistant for chemical engineering simulation
  environments, currently **DWSIM and MATLAB**. Documented status: **Phase 5 complete**. MIT licence.
- Architecture: Data Ingestion (Track A PDFs/HTML, Track B media/video) → automated parsing and entity
  extraction (Blackboard pattern, autonomous agents, key-cycler for API rate limits) → knowledge-base
  synthesis (deduplication, schema validation, conflict resolution; structured JSON chunks) → SFT with
  synthetic QA (~5,300 pairs), QLoRA fine-tuning of Phi-3-mini, ChromaDB with all-MiniLM-L6-v2 →
  FastAPI backend and Next.js frontend.
- README badge and CV: **763 validated chunks** (DWSIM 296, MATLAB 461+). Another part of the README
  quickstart says **"774 Domain Chunks"**. Both figures are published in the UI and the discrepancy is
  recorded here; **no resolution is invented**.
- GGUF builds on Hugging Face: Q4_K_M 2.40 GB, Q5_K_M 2.76 GB, Q8_0 4.06 GB, F16 7.64 GB; usable with
  Ollama.
- No recorded query example was supplied. The knowledge engine renders a labelled placeholder rather
  than a fabricated transcript.
- This portfolio is a **static presentation**; it does not connect to a live LLM.

## 03 — Battery thermal modelling

- Repository README: NTGK (Newman–Tiedemann–Gu–Kim) multiscale thermal framework coupled with the
  Explicit Finite Difference Method (EFDM); 1D transverse conduction through an **8 mm** pouch cell slab;
  volumetric heat generation (ohmic + irreversible + entropic); convective boundary cooling.
- Documented material properties:

  | Material | Diffusivity (approx.) | Specific heat | Conductivity |
  |---|---|---|---|
  | Si-C | 2.38 × 10⁻⁶ m²/s | 900 J/(kg·K) | 4.5 W/(m·K) |
  | Graphite | 3.24 × 10⁻⁶ m²/s | 700 J/(kg·K) | 5.0 W/(m·K) |

- Numerical setup: N = 20 nodes, dz = 0.4211 mm, dt = 0.001892 s, Fo = 0.4 (≤ 0.5 stability); timestep
  set by the faster-diffusing material.
- Heat load: 100 W fast charge, I = 10 A (4C–5C on 2500 mAh/cell × 2), R_int ≈ 0.05 Ω, q_ohm = 5 W,
  ~7 W total thermal load, q_nominal = 100,000 W/m³.
- Cooling: h = 2.5 W/(m²·K) natural convection in a sealed chassis; h ≥ 6.0 W/(m²·K) forced airflow /
  vapour chamber. Throttle threshold **45 °C**.
- **Repository-documented example console output (not experimental data):**
  Si-C at h = 2.5 W/(m²·K): throttle ON at t = 72.34 s, T_core = 45.01 °C. Graphite at h = 2.5
  W/(m²·K): throttle ON at t = 58.12 s, T_core = 45.03 °C.
- The README contains only a placeholder DOI (a Zenodo identifier with `XXXXX` in place of the real
  number). It is **omitted** entirely rather than presented as a citation.
- The CV also describes an ongoing related project, "Battery Aging Simulation: Si-C vs Graphite Anodes
  (PyBaMM)" (Jul 2026–present), using DFN, SEI ageing, an explicit finite-difference thermal solver and
  BMS Schmitt-trigger feedback. It is a **separate** project and is not conflated with this repository.

### Chart provenance

Only two categories of values are plotted, each with provenance displayed beside the chart and in an
accompanying data table:

1. Documented material properties (`src/data/thermal.ts`: diffusivity, specific heat, conductivity).
2. Documented example console output (throttle onset times at h = 2.5 W/(m²·K)).

No temperature-versus-time series, spatial temperature field, or forced-cooling onset time was supplied.
Those views render `DataUnavailable` with an explanation instead of a decorative or extrapolated curve.

## Visual systems (redesign)

The three routes use three different DOM/SVG instruments, not three skins of one diagram. Their
geometry is explicitly labelled illustrative; no geometric spacing, layer thickness or contour
position is presented as a measured result.

| Station | Instrument | Geometry (illustrative) | Selection behaviour |
|---|---|---|---|
| 01 ParaLLM-PyBaMM | `EvidenceNetwork` | Five fanned ruled document planes, routed provenance polylines, five machined stage discs | Select a stage (disc or real button): its document comes forward, touching edges turn Glacier, and the DOM panel shows the documented stage, fields and caveat. Parameter name/unit remain `Unavailable`. |
| 02 ChemE-LLM | `KnowledgeEngine` | Four separated oblique strata in Graphite→Alloy tonal steps, faceted polyhedral core, branching retrieval paths from a query node | Select a layer: one retrieval path turns Glacier and the DOM panel shows its purpose, technologies, evidence and caveat. Status is `Phase 5 complete`; no query transcript or live inference is shown. |
| 03 Battery thermal | `ThermalEnvironment` | Pouch-cell side elevation with material strata, 20 node marks, confined isotherm schematic, 8 mm dimension, convection arrows and a 45 °C throttle marker | Si-C / graphite / comparison switch and documented-metric selection; only committed property and console-output datasets are plotted (ECharts + table). Temperature-time, spatial-field and forced-onset views render `DataUnavailable`. |

The research index (`ResearchIndex`) is one measurement stage: three spatially separated apparatus
previews (left/near, centre/raised, right/receded) share one horizontal rail. Hover/focus changes the
active station and is mirrored by `aria-current`; a semantic text list is the complete alternative.
All preview geometry is labelled schematic.

The inspector (`SpatialInspector`) keeps the 58/42 desktop split, stacks on small screens, and uses a
44 px low-alpha dock (station id + current stage + expand) instead of an opaque control panel. Only
the active tab panel is mounted. The ECharts component is mounted after the page settles (`ThermalChart`),
so no chart root is disposed during a React render.

## Motion and cross-domain sync (motion correction)

The DOM/SVG instruments own their reveal motion; the scene is advisory atmosphere. No scientific value
is created by an animation. All reveal animations use `backwards` fill over a base style that is
already the final composition, so reduced motion removes the animation and every end state applies
synchronously with identical text, geometry and layout.

| Station | Reveal motion | Selection motion |
|---|---|---|
| 01 ParaLLM-PyBaMM | Five ruled planes separate in depth (offset) and yaw (±1.5°) over 600 ms; provenance polylines reveal progressively with a 120 ms stage stagger (literature → extraction → representation → validation → integration). | One documented path turns Glacier, its document comes forward, and the DOM detail reveals in lockstep. Parameter name/unit stay `Unavailable`; Interference marks only the documented `No experimental validation is claimed` warning. |
| 02 ChemE-LLM | Four strata assemble bottom-up with a 110 ms stagger from collapsed y offsets. | The chosen stratum rises and the others settle; other retrieval paths fade, one travelling dash runs to the faceted core, and the core makes a single 4° step with a dwell (never a loop). `Static presentation — no live inference` remains in DOM text. |
| 03 Battery thermal | The pouch-cell cross-section, 8 mm dimension, 20 node marks and throttle marker do not move. | On a documented metric/material change, contours re-space using only `contourSpacings` in `src/data/thermal.ts` (derived from committed series values), propagating outward over ≤900 ms. `Illustrative geometry — no spatial temperature-field data was supplied` and all `Data unavailable` states stay visible throughout; no rainbow map and no invented values. |

The research index previews animate on hover, focus and selection (shallow approach toward the chosen
apparatus); the semantic text list, `aria-current` mirroring, keyboard parity and WebGL-off completeness
are unchanged. The inspector reveals the dock and reading-side blocks with a short stagger on mount and
station selection without hiding text; tabs, prev/index/next, close, expand, heading order and the
single-tabpanel rule are unchanged.

Energy-driven hairlines read `useField().motionBus.signals.energy` in a rAF loop and write a CSS custom
property to a DOM ref at ≤10 Hz; no React state is set per frame and reduced motion writes the neutral
value once.

### Cross-domain events dispatched by the DOM instruments

| Event | Detail payload | Trigger |
|---|---|---|
| `field:station-stage` | `{ slug: "parallm-pybamm", id: <evidence node id>, label: <documented stage> }` | Evidence stage selection (also dispatched once on mount for direct links). |
| `field:station-stage` | `{ slug: "cheme-llm", id: <stratum id>, label: <documented layer label> }` | Knowledge stratum selection (also dispatched once on mount). |
| `field:station-metric` | `{ slug: "battery-thermal", id: <documented dataset id>, label: <dataset title> }` | Documented thermal metric selection (also dispatched once on mount). |
| `field:station-clear` | `{ slug }` | Instrument unmount, inspector close or return to the overview. |

Events are advisory only: the DOM text remains the source of truth and a listenerless scene never
breaks reading or navigation.

## Integrity rules applied

- Every nonzero numeric value rendered in a chart has a committed source in the data files above.
- Text in the DOM (reading panel, instrument, data tables) carries all critical facts; the 3D canvas is
  atmosphere, never the sole carrier of information.
- Unsupported fields are labelled "Unavailable" or "not supplied"; no plausible substitutes are used.
- Model output from a repository example is never described as measurement or experimental validation.
- Tab changes in the inspector never move the camera; the scene settles in inspector mode.

## V3 DOM effect integration (FX-01 / 03 / 04 / 06 / 07 / 08 / 09)

The research DOM remains the authoritative source of every fact. The scene listens to the advisory
`field:v3-effect` event and never supplies a value; a listenerless scene changes nothing in the
reading panels. All effect controls are real buttons or focusable text with a ≥44 px touch target,
and every annotation below is copied from the data files listed in the source ledger.

| Effect | DOM control / mirror | `field:v3-effect` detail | Reduced / OFF final state |
|---|---|---|---|
| FX-01 Liquid reveal | `LiquidAnnotations` in all three instruments; lens reads `useField().effectBus.signals.liquid` and writes CSS custom properties at ≤10 Hz from refs. Lines are documented stage summaries, layer purposes or documented setup values. Touch tap-hold 600 ms and keyboard focus give the same reading. | (bus only; no event) | Lens off, all documented lines at full legibility from first paint. |
| FX-03 Momentum | Dock `ROTATE −15°` / `ROTATE +15°` / `REST` buttons (≥44 px, no overlap) and a mono status; the faceted core's outer SVG group and a long Frost orientation needle carry the committed ±15° rest orientation. | `{ id: "momentum", action: "start" \| "end", value: signed degrees }` | `0` (rest) applied synchronously; status reads `REST — Rest — no inertia`. |
| FX-04 Disintegration | `PROBE / DISPERSE` button and `role="status"` message `Probing …` → `Probing … reassembled`; the DOM half is an illustrative core highlight only, explicitly captioned `Illustrative core highlight — no sampled-point result is drawn here.` The sampled-point arc belongs to the scene engine. Also calls `effectBus.trigger("disintegration", 1)`. | `{ id: "disintegration", action: "start" \| "end" }` | Reassembled end frame and full status string written at once. |
| FX-06 Specimen flip | Dock `VIEW / EXPLODE` control; reading-side layer brief lists separator, electrode layers, `8 mm pouch cell slab`, `N = 20 nodes · dz = 0.4211 mm`, `Fo = 0.4 (≤ 0.5 stability)` and `45 °C throttle threshold`, followed by the exact `illustrativeNote` and a `Data unavailable` card. Also calls `effectBus.trigger("flip", 1 \| 0)`. | `{ id: "flip", action: "start" \| "end", value: 1 exploded / 0 assembled }` | Plates assembled immediately; layer brief, exact caveat and unavailable card unchanged. |
| FX-07 / FX-05 / FX-08 travel | Research entry settles FX-08. Station travel starts FX-02 (only when no flythrough is already active) and FX-05 at the boundary; genie ends after 280 ms and clip starts only 220 ms later. A >1 facet jump uses the earned FX-07 tunnel instead of clip. Every `start` has a matching `end`, including on route change/unmount. | `{ id: "flythrough" \| "clip" \| "genie" \| "tunnel", action: "start" \| "end" }` | `start` and `end` dispatched synchronously in order; no animation and identical text. |
| FX-09 Carousel | Station links and text list keep `aria-current`; a ≤10 Hz rAF loop reads `effectBus.signals.carouselIndex` and mirrors it into `aria-current`, station/list highlighting, rail marks and a mono `role="status"` readout through refs (no React state per frame). ArrowLeft / ArrowRight select facets. | (bus mirror; travel events as above) | Mirror applied once from the bus at index 0 or the deep-link index. |

### Minimal dock adjustment

`ART_DIRECTION.md` §6 reserves one compact dock for station id, stage label and expand. V3 adds one
station-specific effect row inside that same hairline dock: momentum buttons on `cheme-llm`, the
specimen toggle on `battery-thermal`, none on `parallm-pybamm`. The dock stays outside `<main>` text
and both HUD bands, remains ≤56 px high on desktop, and becomes a wrapped ≥44 px control row when the
inspector stacks on tablet/phone. The stage label is truncated (not removed) when effects are present.
This is the only V3 layout adjustment to the dock; the 58/42 split, single tabpanel, heading order,
keyboard tabs and stacking order are unchanged.

### Integrity notes added for V3

- No numeric result, temperature field, forced-cooling onset time or query transcript is drawn in
  canvas or in a DOM effect layer. The lens reveals only documented summaries already present in
  `src/data/parallm.ts`, `src/data/cheme.ts` and `src/data/thermal.ts`.
- `Data unavailable` cards in the thermal instrument and in the persistent reading-side layer brief
  stay mounted through flip, probe, carousel and phase transitions.
- `Static presentation — no live inference`, `does not connect to a live LLM`, `Illustrative geometry —
  no spatial temperature-field data was supplied`, `N = 20`, `dz = 0.4211 mm`, `Fo = 0.4`,
  `45 °C throttle threshold`, `94.6 / 92.8`, `37-item`, `763` and `774` remain verbatim DOM text.

