# THE FIELD — execution plan

Owner: manager (main session). Scope: implementation, integration, QA and delivery of THE FIELD.
Source of truth for all ownership and APIs: `docs/CONTRACTS.md`. The three implementation
assignments are recorded in `.opencode/agents/portfolio/{interface,environment-3d,research-viz}.md`.
See `docs/AGENT_DECISIONS.md` for the model, delegation and toolchain decisions this plan assumes.

## Ground rules (apply in every phase)

- Exclusive path ownership per `docs/CONTRACTS.md`; no two agents edit the same file.
- Import shared APIs from `@/types`, `@/components/field-provider`, `@/hooks/useEnvironment`,
  `@/lib/tokens`, `@/lib/scene-config`, `@/data/site`, `@/components/section-sync` — never redefine them.
- Non-negotiable rules: critical facts as real DOM text outside the canvas; no fabricated data;
  GSAP = camera/scene only, anime.js = interface only; CSS variables for colour; native cursor on
  interactive elements; no sound, no hover-only essential content, always-visible keyboard focus.
- Delegation is flattened: child sessions have no `subagent`/`task` tool. The main session launches
  the three specialists directly; this manager agent authors contracts, coordinates and reviews.

## Phase 0 — Foundation (complete)

Manager established the shared layer before specialist work: root configs (`package.json`,
`tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `vitest.config.ts`, `.env.example`),
`src/types/**`, `src/lib/**`, `src/hooks/**`, `src/data/site.ts`, `src/components/field-provider.tsx`,
`src/components/section-sync.tsx`, `docs/CONTRACTS.md` and the agent definitions. Dependencies pinned
and installed; `npm run check` pipeline defined (typecheck → lint → test → build).

**Gate:** shared APIs compile and contracts name every required export before any specialist starts.

## Phase 1 — Three specialist assignments (main session launches directly)

| Assignment | Exclusive ownership | Required deliverables |
|---|---|---|
| Interface / Design Engineer | `src/app/globals.css`, `src/components/shell/**`, `src/components/ui/**`, `src/components/profile/**`, `src/components/contact/**`, `src/app/profile/page.tsx`, `src/app/contact/page.tsx`, `docs/DESIGN_TOKENS.md` | CSS variables/resets/focus rings/reduced-motion/print; shell exports `Header`, `LowerRail`, `NavigationIndex`, `CalibrationSequence`, `MotionToggle`; UI exports `Reticle`, `Panel`, generic `Tabs`, `Action`, `Status`, `SkipLink`; print-ready sanitized `/profile` CV and `/contact`. |
| 3D Environment Engineer | `src/components/scene/**`, `docs/SCENE_ARCHITECTURE.md` | Aperture Assembly (rings, probe, planes, contour/particle fields); `SceneMount` default export with `next/dynamic` `ssr:false`, WebGL check, error boundary, static fallback; `SceneFallback`; `src/lib/webgl-detect.ts` `hasWebGL()`; `frameloop="demand"`, adaptive DPR, reduced-motion/mobile tiers. |
| Research / Visualization Engineer | `src/data/projects.ts`, `src/data/parallm.ts`, `src/data/cheme.ts`, `src/data/thermal.ts`, `src/components/inspector/**`, `src/components/research/**`, `src/app/research/**`, `docs/RESEARCH_DATA.md` | `projects`/`getProject`/`projectSlugs` in station order; `SpatialInspector` (tabs Overview/Method/Evidence/Results/Artifacts, 58/42 split, prev/next/close); named research visualizers; `/research` and `/research/[slug]` server pages with `generateStaticParams()`/`generateMetadata()`; provenance-backed data only. |

Each brief restates the contracts, the shared APIs, the non-negotiable rules and the scientific/privacy
constraints. Specialists report completed work, files touched, exposed interfaces, added dependencies,
tests run, limitations and outstanding work. No nested delegation is attempted.

**Gate:** all three briefs issued with non-overlapping paths; no specialist begins outside its table row.

## Phase 2 — Parallel implementation

Specialists work concurrently (at most four agents total) inside their owned paths. The manager stays
available for contract clarifications only and does not edit specialist-owned files. Work in progress
is not merged into shared files until the owning specialist reports completion.

**Gate:** each specialist reports completion with an explicit interface list and limitations.

## Phase 3 — Integration (manager)

1. Collect and review every specialist report against the acceptance criteria; a successful report is
   not proof the app works.
2. Verify ownership boundaries and that required exports/signatures match `docs/CONTRACTS.md`.
3. Wire the manager-owned application layer: `src/app/layout.tsx` (FieldProvider, persistent shell,
   scene mount), `src/app/page.tsx`, and `not-found`/`error`/`loading`/`sitemap`/`robots`/`opengraph-image`.
4. Confirm every route renders `<SectionSync/>` so the global instrument layer tracks location.
5. Audit cross-cutting invariants: critical facts present as DOM text; GSAP/anime.js property separation;
   colour via CSS variables; privacy exclusions (roll number, phone, student email); scientific claims
   (PARALLM/ChemE-LLM/Thermal caveats, placeholder DOI omitted, `DataUnavailable` fallbacks); links
   limited to verified URLs.
6. Run `npm run check`; fix critical integration issues before handing off to QA.

**Gate:** typecheck, lint, tests and production build pass on the integrated tree.

## Phase 4 — QA / performance review (read-only)

Engage the QA / Performance Reviewer with read-only access; it writes only `docs/QA_REPORT.md`.
Scope: TypeScript, ESLint, production build, all seven user-facing routes by direct URL
(`/`, `/research`, the three `/research/[slug]` pages, `/profile`, `/contact`) plus system routes,
component tests, keyboard navigation and focus visibility, reduced motion, WebGL fallback, responsive
tiers, contrast, secret leakage, dependency intent, console errors, scientific-integrity claims and
link correctness. QA suggests concrete fixes with file paths; the manager applies critical ones and
the report records rerun results.

**Gate:** no open critical findings, or each is fixed and re-verified in `docs/QA_REPORT.md`.

## Phase 5 — Delivery

Final `npm run check`, inspect the staged diff for secrets before committing, keep commits meaningful,
and hand off with a short report of known limitations (including the flattened-delegation constraint).
Ship the sanitized print-ready web CV at `/profile`; later generate a sanitized PDF from that print view once the CV source is supplied (raw LaTeX stays outside the repo).

**Gate:** clean check run, secret-free diff, complete QA report, and documented limitations.
