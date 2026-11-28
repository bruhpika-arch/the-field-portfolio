# THE FIELD — shared implementation contracts

Owner: manager (main session). All specialists MUST read this file before editing.
Do not edit files outside your assigned ownership table.

## Path ownership

| Agent | Owns (exclusive) |
|---|---|
| Manager / main session | `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/{not-found,error,loading,sitemap,robots,opengraph-image}.*`, `src/components/field-provider.tsx`, `src/components/section-sync.tsx`, `src/types/**`, `src/lib/**`, `src/hooks/**`, `src/data/site.ts`, root configs, `README.md`, `docs/CONTRACTS.md`, `docs/AGENT_DECISIONS.md`, `docs/QA_REPORT.md` |
| Interface / Design Engineer | `src/app/globals.css`, `src/components/shell/**`, `src/components/ui/**`, `src/components/profile/**`, `src/components/contact/**`, `src/app/profile/page.tsx`, `src/app/contact/page.tsx`, `docs/DESIGN_TOKENS.md` |
| 3D Environment Engineer | `src/components/scene/**`, `docs/SCENE_ARCHITECTURE.md` |
| Research / Visualization Engineer | `src/data/projects.ts`, `src/data/parallm.ts`, `src/data/cheme.ts`, `src/data/thermal.ts`, `src/components/inspector/**`, `src/components/research/**`, `src/app/research/**`, `docs/RESEARCH_DATA.md` |
| QA / Performance Reviewer | Read-only everywhere; writes only `docs/QA_REPORT.md` |

## Shared APIs (already implemented — import, do not redefine)

- `@/types` — `Section`, `ProjectSlug`, `StationId`, `SceneMode`, `MotionSetting`, `MediaMode`, `Project`, `ProjectStage`, `ProjectResult`, `DataProvenance`, `FieldState`.
- `@/components/field-provider` — `FieldProvider`, `useField()`. `useField()` returns `{ state, setSection, setActiveStation, setHovered, setSelected, setInspectorOpen, setMotion, setCalibrationDone }`.
- `@/hooks/useEnvironment` — `useMediaMode()`, `useReducedMotion()`.
- `@/lib/tokens` — `tokens`, `tokenList` (hex palette). CSS variables are `--void`, `--graphite`, `--frost`, `--alloy`, `--glacier`, `--interference` plus `--space-1..6`, `--font-display`, `--font-interface`, `--font-instrument`.
- `@/lib/scene-config` — `sceneConfig` with `particles`, `dpr`, `camera`, `contourLines`, `reducedMotionDuration`.
- `@/data/site` — `site` (identity, nav, verified links, env-overridable email).
- `@/components/section-sync` — `<SectionSync section="…" projectSlug={…} />`; every route renders it so the global instrument layer knows where it is.
- `@/components/scroll-probe` — `<ScrollProbe />`; mounted on `/` to map page scroll to `state.scrollProgress` (clamped 0–1, reversible) for guided camera movement.
- `FieldState.scrollProgress` is available for camera choreography; keep it damped and reversible.

**Ownership exception:** `src/lib/webgl-detect.ts` is authored by the 3D engineer despite `src/lib/**` otherwise belonging to the manager.

## Required exports

### Interface engineer
- `src/app/globals.css` — CSS variables above, resets, focus-visible rings, reduced-motion media query, print stylesheet.
- `src/components/shell/index.ts` → `Header`, `LowerRail`, `NavigationIndex`, `CalibrationSequence`, `MotionToggle` (all named function components, no props).
- `src/components/ui/index.ts` → `Reticle`, `Panel({children, className?, as?})`, `Tabs<T extends string>({items: {id:T,label:string}[], value:T, onChange:(id:T)=>void, label:string})`, `Action({href?, children, variant?: "primary"|"quiet", onClick?})`, `Status({tone:"active"|"idle"|"warning", children})`, `SkipLink`.
- `src/app/profile/page.tsx` and `src/app/contact/page.tsx` default-export server components rendering `<SectionSync …/>` plus their page components.

### 3D engineer
- `src/components/scene/SceneMount.tsx` default export `SceneMount({ className? }: { className?: string })` — client wrapper using `next/dynamic` with `ssr:false`, WebGL capability check, error boundary, and a static CSS fallback. This is the only scene entry point other agents may import.
- `src/components/scene/index.ts` re-exporting `SceneMount` and `SceneFallback`.
- `src/lib/webgl-detect.ts` → `hasWebGL(): boolean`.

### Research engineer
- `src/data/projects.ts` → `projects: Project[]`, `getProject(slug: ProjectSlug): Project`, `projectSlugs: ProjectSlug[]`, in station order.
- `src/components/inspector/SpatialInspector.tsx` → `SpatialInspector({ project }: { project: Project })`; reads `useField()` for close/prev/next; renders tabs Overview / Method / Evidence / Results / Artifacts; left 58% scene via `<SceneMount/>`, right 42% scrollable reading panel.
- `src/components/research/{EvidenceNetwork,KnowledgeEngine,ThermalEnvironment,DataUnavailable,ThermalChart}.tsx` named exports.
- `src/app/research/page.tsx` and `src/app/research/[slug]/page.tsx` default-export server components; use `generateStaticParams()` and `generateMetadata()`.

## Non-negotiable rules

1. Every critical fact must exist as real DOM text outside the 3D canvas.
2. No fabricated data. Thermal charts render only from a committed dataset with provenance, otherwise `DataUnavailable`.
3. GSAP animates camera/scene only; anime.js animates interface only. Never the same element/property.
4. Use CSS variables for colour; no hardcoded hex in components except `tokens`.
5. Native cursor restored on `a`, `input`, `button`, `textarea`, `[role="button"]`, text selection.
6. No sound. No hover-only essential content. Keyboard focus always visible.
