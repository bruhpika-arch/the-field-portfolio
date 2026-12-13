# THE FIELD — verified agent decisions

Recorded by: portfolio manager (bounded documentation task). Date: 2026-11-28.
These decisions constrain implementation; `docs/CONTRACTS.md` remains authoritative for ownership and APIs.

**Verification basis.** `[Local]` = re-verified in this workspace (config files, installed packages,
agent definitions, runtime metadata). `[Manager]` = verified upstream by the main session and recorded
here as supplied; it was not re-benchmarked or re-sourced in this bounded documentation task.

## 1. Model and delegation

| Decision | Rationale / evidence |
|---|---|
| Active model is `opencode/hy4-flash-free` — "Hy4 flash Free", variants `none`/`high`, cost 0. `[Local]` | Verified with the installed OpenCode v2.4.2 model catalog in this session (`opencode --version`; models query filtered to `hy4`). |
| All agents inherit the active model; no per-agent model overrides or invented IDs. `[Local]` | Frontmatter of `.opencode/agents/portfolio/*.md` declares only `description`, `mode` and `tools` — no `model` key; specialist launches omit the `model` parameter. |
| The main OpenCode session acts as Portfolio Manager and has a `subagent` tool; it launches specialists with explicit file ownership. `[Local]` | Tool catalog of the main session includes `subagent`. Creative Direction was launched first to author `docs/ART_DIRECTION.md`; then 3D Environment, Research Visualisation and Interface & Interaction were launched concurrently; QA reviews independently afterwards. |
| Child sessions are not assumed to have nested delegation tools. `[Local]` | The manager does not promise manager→manager nesting; the executed hierarchy is main session (manager) → five specialists, which is reported truthfully. |

## 2. Toolchain and pinned stack `[Local]`

Versions verified from `package.json` and resolved `node_modules` package manifests.

| Package | Version | Role |
|---|---|---|
| `next` | 16.4.6 | App Router framework |
| `react` / `react-dom` | 19.3.1 | UI runtime |
| `three` | 0.187.0 | 3D primitives |
| `@react-three/fiber` | 9.8.2 | React renderer for three |
| `@react-three/drei` | 10.7.9 | Scene helpers |
| `gsap` | 3.15.1 | Camera/scene animation only |
| `animejs` | 4.5.0 | Interface animation only |
| `echarts` + `echarts-for-react` | 6.1.0 + 3.1.0 | Research charts |
| `typescript` | 6.0.3 | Typechecking (`tsc --noEmit`) |
| `eslint` (+ `eslint-config-next` 16.4.6) | 9.39.5 | Linting |

**Peer-dependency correction:** the initially chosen TypeScript 7.0.2 and ESLint 10.16.0 produced hard peer
conflicts with `typescript-eslint` (requires `<6.1`) and the ESLint plugins bundled by
`eslint-config-next` (require `<=9`). Versions were pinned to the compatible pair above after
`npm install` surfaced the conflicts; this avoids overriding incompatible peers in the shipped lockfile.

- **npm is the single package manager.** `[Local]` — scripts and config are npm-based; no competing
  lockfile/manifest is introduced.
- **Next 16 removed `next lint`; ESLint CLI with flat config is used instead.** `[Local]` —
  `package.json` defines `lint: "eslint ."`, and `eslint.config.mjs` uses `defineConfig`/`globalIgnores`
  with the Next core-web-vitals and TypeScript presets. `npm run check` chains typecheck → lint → test → build.

## 3. Libraries evaluated and intentionally NOT installed `[Manager]`

| Library | Decision | Rationale |
|---|---|---|
| Watermelon UI | Rejected | npm packages are stale/unrelated to the intended component system. |
| Kokonut UI | Rejected | Copy-paste Tailwind registry that would duplicate our animation/design system. |
| React Bits | Rejected | Copy-paste Tailwind registry that would duplicate our animation/design system. |

Custom components are built instead, driven by the locally defined token palette and the GSAP/anime.js
split, so visual motion and colour remain under contract control rather than importing a second system.

## 4. Scientific-integrity decisions `[Manager]`

- **PARALLM:** state explicitly that **"no experimental validation is claimed"**. Include the CV
  benchmark with its exact caveat: **37 items, six documents, three runs; oracle-located arm achieved
  94.6% value extraction and 92.8% provenance accuracy; the supplied evidence windows are NOT
  end-to-end retrieval.** No broader performance claim is made.
- **ChemE-LLM:** publish **763 KB chunks** as shown in the README badge and the CV, and document the
  README's conflicting **774** figure in `docs/RESEARCH_DATA.md` rather than inventing a resolution.
  Describe the ingestion → KB → SFT/QLoRA → ChromaDB RAG → FastAPI/Next.js pipeline only; **no live-LLM claim**.
- **Thermal:** omit the repository's unresolved placeholder DOI; use only documented properties,
  conditions and example console output. Time-series and spatial fields render as `DataUnavailable`
  rather than fabricated curves. Charts are driven only by a committed, provenance-backed dataset
  (contract rule 2).

## 5. Privacy decision `[Manager]`

Exclude from all published surfaces: the CV roll number, the personal phone number and the student
email (which embeds the roll number). Their literal values are deliberately not reproduced in any
committed file. Publish only `harshithkenkary@gmail.com` and the CV LinkedIn URL.
This is enforced in `src/data/site.ts` (email via an env-overridable public value) and must be
re-checked during integration and QA secret scanning.

## 6. Baseline QA verification `[Local]`

The pre-existing `docs/QA_REPORT.md` claimed "no console errors or page errors on any of the 7 routes". Independent browser verification on 2026-11-28 with bundled Chromium (WebGL enabled) disproved this:

- All four 3D routes logged a React hydration mismatch from `src/components/scene/SceneFallback.tsx` (randomised SVG line coordinates generated during render).
- All three inspector routes additionally logged "Attempted to synchronously unmount a root while React was already rendering" (eager tab panels / chart wrapper).
- A `THREE.Clock` deprecation warning originates in the installed three/R3F stack.

These are assigned to the 3D Environment and Research Visualisation agents respectively; QA must re-verify with real browser console output rather than relying on the old report. Baseline screenshots are committed in `docs/screenshots/baseline/` for before/after comparison.

## 7. CV / profile delivery format `[Manager]`

No LaTeX toolchain exists and no PDF was originally supplied. Ship a **sanitized, print-ready web CV on
`/profile`** using the interface engineer's print stylesheet. After the owner supplied the LaTeX CV
source, a sanitized PDF was generated from that print view with headless Chromium and committed at
`public/cv/harshith-bhardwaz-kenkari-cv.pdf`. The raw LaTeX source (which contains private identifiers)
is deliberately kept outside the repository; the PDF's extracted text was scanned and contains no roll
number, phone number or student email.

## 8. V4 multi-experience deferral `[Manager]` (2026-12-13)

- **Decision:** V4 (multi-experience portfolio — selector homepage plus THE FIELD / THE EDITORIAL / THE TERMINAL / THE LAB over one shared content source) is registered as **PLANNED in `docs/ROADMAP.md` and `docs/TODO.md`, and is not implemented**. `[Manager]`
- **Rationale:** the owner brief gates V4 on V2 approval, V3 approval, review of the shared content architecture, an approved design/research phase, and an explicit instruction to start. V2 (QA-passed baseline) and V3 (final QA PASS, `docs/QA_REPORT.md`, with V05 a documented non-blocking FAIL) are complete, but the remaining gates are open; satisfied dependencies do not authorise early implementation, and no V4 work happens during V2/V3 follow-ups. `[Manager]`
- **Consequence:** specialists receive no V4 path ownership and write no V4 code until the gate passes; the architecture reservation lives in `docs/CONTRACTS.md` ("Future reservation — V4"), and the manager owns any future routing decision (today `/` is THE FIELD home; the brief's selector-at-`/` proposal is undecided and must preserve direct URLs/history for existing routes). `[Manager]`
- **Detailed-brief registration (2026-12-13):** the owner's detailed V4 choreography/animation/switching/proof specification and moodboard were received and integrated into `docs/ROADMAP.md`, `docs/TODO.md` and `docs/CONTRACTS.md`. Receipt of the detailed brief is **not** phase approval: implementation still requires the shared-content review, prototype approval before building all four experiences, and explicit owner approval. V4 proof, when built, must be screen recordings of the running application — static screenshots are not accepted for interaction claims. `[Manager]`
