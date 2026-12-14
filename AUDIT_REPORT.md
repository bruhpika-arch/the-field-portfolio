# THE FIELD — Portfolio-Wide Deep Audit Report

**Date:** 2026-12-14 · **Branch:** `feat/portfolio-deep-audit-sprint` (from `main` @ `8cfc1d8`) · **Production:** https://the-field-portfolio.vercel.app
**Method:** 7 parallel specialist agents (architecture, content integrity, Lab visualisation, Editorial, Field/Terminal, performance/a11y/QA, live production/upstream verification) + manager spot-verification of every P0/P1 in source or by recomputation. Headless-Chrome direct-entry dumps were exercised for `/lab`, `/research/*`, `/editorial` (Agent C). No screenshot evidence yet — visual QA is Phase 10 work, listed in `IMPLEMENTATION_REPORT.md` when done.

Severity: **P0** broken/critical · **P1** serious · **P2** meaningful · **P3** polish.

---

## 1. Executive summary

The portfolio is in far better shape than its sprawl suggests. **No fabricated research claims were found anywhere.** Provenance labelling, unavailable-data states, and the unresolved ChemE 763/774 treatment are exemplary. Typecheck, lint, and 47/47 tests pass. Production serves all 11 routes with real content.

The defects cluster in four places: (1) the **Lab chart can latch forever** on "Preparing chart…" (reproduced); (2) **Editorial print/PDF is broken** (frost-on-white, closed details dropped); (3) **Terminal traps keyboard focus** and **OS reduced-motion is ignored by default**; (4) **production SEO identity points at a preview hostname**. Content needs two ParaLLM corrections (selective benchmark reporting, stale version status) and two inherited thermal labelling defects (Fo arithmetic, h=6/12 conflation).

## 2. Architecture findings (Agent A)

Routing is coherent: one layout shell (`layout.tsx:64-74`), per-route `SectionSync`, experience switching via window-event transition overlay with Esc-cancel and Skip. The data layer (`src/data/*`) is largely a true single source of truth — 46 import sites, `projects.ts` composes the three project submodules.

| ID | Sev | Finding | Evidence | Fix / verify |
|---|---|---|---|---|
| A-F1 | **P1** | Prod canonical/OG/sitemap/robots use a per-deployment Vercel preview hostname; `NEXT_PUBLIC_SITE_URL` unset, `VERCEL_URL` fallback wins | `layout.tsx:15-17,43`, `sitemap.ts`, `robots.ts` (verified live) | Stable canonical fallback to production domain; verify in built HTML |
| A-F2 | P2 | Motion/effect buses only `advance()` in WebGL ticker → stale phase labels on scene-less routes | `AmbientTicker.tsx:27-42`, `PhaseReadout.tsx:19-24` | Advance phase from scroll probe too; verify labels per route |
| A-F3 | P2 | `/motion-lab` has no `SectionSync` → stale `aria-current` after client nav | `motion-lab/page.tsx` absence | Add SectionSync |
| A-F4 | P2 | Station roster hardcoded (`field/page.tsx:182-210`); preview variants positional (`ResearchIndex.tsx:23`) | as cited | Derive from `projects[]`/`visualizer` |
| A-F5 | P2 | Material/throttle literals duplicated vs `thermal.ts` | `projects.ts:139,147`, `ThermalEnvironment.tsx:191,197` | Interpolate from `materials[]` |
| A-F6 | P2 | Route registries ×5; sitemap slugs not derived from `projectSlugs` | `sitemap.ts:8-20` et al. | Derive sitemap from registries |
| A-F7 | P2 | No `global-error.tsx` (root-layout failures escape `error.tsx`) | `app/error.tsx:5` | Add global-error boundary |
| A-F8 | P3 | Dead `ui/{Panel,Tabs,Action}`; two `IrisReveal` APIs; `BANDS` ×2; WebGL probe ×2 | `ui/index.ts`, etc. | Remove/consolidate |
| A-F9 | P3 | `ScrollProbe` unconditional rAF every route incl. OFF | `scroll-probe.tsx:46-52` | Gate on motion/visibility |

## 3. Experience-by-experience findings

### THE LAB (Agent C) — highest-risk surface

| ID | Sev | Finding | Evidence | Fix / verify |
|---|---|---|---|---|
| L-1 | **P0** | Chart latch: double-rAF gate + `next/dynamic(ssr:false)` + echarts-for-react `finished` gate — three unbounded waits, no timeout/ErrorBoundary. Reproduced cold dev direct-entry (pending at 20s/120s); warm prod fine | `ThermalChart.tsx:11-14,38-48,115-125` | Direct `echarts/core` + bounded pending→ready/failed machine + table fallback; verify cold/hidden-tab direct entry |
| L-2 | **P1** | Manufactured isotherm contours from bar ratios (invented middle band), `basis` never rendered | `thermal.ts:203-211`, `ThermalEnvironment.tsx:137-152` | Remove contours (or 2 material bands max, no morph, render basis) |
| L-3 | **P1** | 20 node marks on wrong axis (horizontal vs 8mm vertical thickness) | `ThermalEnvironment.tsx:125-132` vs `:154-160` | Vertical node column labelled dz |
| L-4 | **P1** | ParaLLM diagram reorders canonical stages (V2.2 dossier before V2.1 validation) | `parallm.ts:34-115`, `EvidenceNetwork.tsx:39` | Rebuild in canonical order; render edge labels |
| L-5 | **P1** | ChemE diagram conflates offline training with query-time retrieval (query drawn through ingestion/training) | `KnowledgeEngine.tsx:53-56,162-172` | Split build-time vs query-time paths |
| L-6 | **P1** | Single-material filter rescales y-axis (700 vs 900 bars both fill plot) | `ThermalChart.tsx:84-91` | Fixed `yAxis.max` per dataset |
| L-7 | P2 | Invisible outer contour (≈1:1 contrast); missing 5th stratum tone; duplicate SVG+button tab stops; `/lab` two unsynchronised charts; undocumented "Separator/Electrode" labels | as cited in C report | Fix tones/contrast; single control set; one lab state owner; source or drop labels |

Kept (verified right): always-present data tables, honest unavailable cards, schematic labelling, 44px targets.

### THE EDITORIAL (Agent D)

| ID | Sev | Finding | Evidence | Fix / verify |
|---|---|---|---|---|
| E-1 | **P0** | Print/PDF: frost-on-white ≈1.2:1 with backgrounds off; zero print rules in Editorial CSS | `editorial.module.css` (no print block), `globals.css:2423-2429` | Editorial print block (ink on white); verify print preview bg-off |
| E-2 | **P0** | Print drops Methodology & Limitations (closed `<details>`) | `editorial/page.tsx:96-109` | Expand in print via CSS |
| E-3 | P1 | Case-study anatomy incomplete: no problem (`overview[]`), implementation (`stages[]`) never rendered; approach merged with limitations | `page.tsx:6-17` imports; `types/index.ts:86,89` | Render Problem standfirst + Approach/Limitations disclosures from data |
| E-4 | P1 | Hierarchy inversion (h2 44px < h3 52px); masthead 120px violates ≤56px invariant | `editorial.module.css:39-45,94-98,126-132` | Swap caps; cap masthead 3.5rem |
| E-5 | P1 | Figure asymmetry (only battery gets data figure; brittle `documentedThermalDatasets[0]`); §2 thins profile data; no article `id`s; figure after links on mobile | as cited | Bind by `id`, add figures/data lines per project, TOC ids, reorder mobile |
| E-6 | P2 | No type tokens; 10px microtype; print link URLs missing; no PrintControl on page | as cited | Tokens, URL expansion in print, parameterised PrintControl |

### THE FIELD (Agent E)

| ID | Sev | Finding | Evidence | Fix / verify |
|---|---|---|---|---|
| F-01 | **P1** | 755-line `StationApparatus` never visible on any route (scene mode `stations` only on `/research`, which mounts no canvas); camera still flies to stations behind opaque traverse | `field-provider.tsx:219-225`, `CanvasScene.tsx:133-135`, `CameraRig.tsx:69-94` | **Decision required** (see plan): atmospheric-only vs mount-stations |
| F-02 | P2 | Fallback incoherence: OFF = blank; no-WebGL SVG stale (3 bands vs current 2); reduced still dollies through 6 waypoints | `SceneGate.tsx:12`, `SceneFallback.tsx:70-80`, `CameraRig.tsx:294-318` | OFF renders updated fallback; freeze reduced camera at WP0 |
| F-03 | P2 | Swarm proxies desync on scroll; arrival gate polls forever, no watchdog | `SwarmConstruction.tsx:51-63,932`, `arrival.tsx:193-203` | Finish on scroll; watchdog to FINAL |
| F-04 | P2 | Inspector mobile Expand dead; dock below fold; copy false when stacked | `SpatialInspector.module.css:563-607` | Mobile-only fix |
| F-05 | P3 | 9 sr-only h2 phase/waypoint headings pollute outline; dead gimbal-C tween; double WebGL probes; 60fps behind opaque traverse | as cited | Demote headings; delete dead code; single probe; occlusion gate |

### THE TERMINAL (Agent E)

| ID | Sev | Finding | Evidence | Fix / verify |
|---|---|---|---|---|
| T-01 | **P0** | Focus trap: every Tab `preventDefault()` (no Shift+Tab, no fall-through), autofocus on mount, Escape post-boot inert → keyboard exit impossible | `TerminalExperience.tsx:173-177,547-565` (manager-verified) | Shift+Tab pass-through; fall-through when no candidates; test |
| T-02 | **P1** | `help` truncates args to 2 (`slice(0,2)`) hiding working commands; topic lists inconsistent ×3 | `terminal-commands.ts:280` | Render all args; unify topics; snapshot test |
| T-03 | P2 | Focus lost on stage change; boot silent to SR; autoscroll steals reading position; aperture inspect pointer-only; history draft lost/duplicates; mobile stage off-screen | as cited | Focus heading on stage-control changes; boot announcement; stick-to-bottom; keyboard readout; draft stash |
| T-04 | P3 | Decorative "SESSION 001 / 80×24" dishonesty; sub-44px chips; 1px focus outline | as cited | Honest labels; 44px; 2px outline |

Sound: whitelist-only dispatch, no eval/shell, all 26 commands + aliases live, 18/18 terminal tests pass.

## 4. Content & research integrity (Agent B + live verification)

**No P0. No fabricated claims.** Full inventory in `CONTENT_AUDIT.md`.

| ID | Sev | Finding |
|---|---|---|
| C-1 | **P1** | ParaLLM benchmark best-arm-only: ±std, split basis, model, probe-window detail, and real-BM25 arm (0.573) omitted (`parallm.ts:188`) |
| C-2 | P2 | ParaLLM status stale vs upstream HEAD (v0.2.0b1 + v0.3 milestones; V2.5 closed-unmet gating V2.6; portfolio omits V2.5) |
| C-3 | P2 | Thermal Fo=0.4 inconsistent with documented dt/dz/α (actual ≈0.0254/0.0346) — inherited upstream; manager recomputed |
| C-4 | P2 | Cooling conflation: "h ≥ 6.0 forced/vapour chamber" vs upstream table (6.0 mixed/partial; 12.0 forced) |
| C-5 | P2 | ChemE 763 vs 774: upstream-verified conflict (763 ×3, 774 ×1; 296+461=757, "461+" unresolved). Portfolio handling correct — **stays unresolved** |
| C-6 | P2 | Battery Aging (Jul 2026–present) unverifiable from repo/shipped CV (CV-asserted; correctly segregated) |
| C-7 | P3 | Surname Kenkari/Kenkary conflict upstream; shipped CV lacks benchmark/763/aging text (attribution to fuller CV unverifiable) |

RINL dates (`MAY 2026 — JUN 2026`, `profile.ts:84`) and CGPA 8.37 render identically from the single source on all four surfaces — **no conflict** (Lab simply doesn't render experience).

## 5. Visual design

Distinct per-world languages are real and worth preserving (Field void/WebGL, Editorial graphite/Bodoni print-inspired, Terminal mono workbench, Lab bench). Defects are local: Editorial hierarchy inversion + 120px masthead (E-4), Lab invisible contour + missing stratum tone (L-7), Field fallback silhouette drift (F-02). No generic-template drift found; no stock imagery used as evidence.

## 6. Accessibility (Agents D/E/F)

Strong base: skip link, focus-visible outlines, exemplary NavigationIndex dialog + inspector tabs, canvas-free DOM content, chart tables. Defects: **T-01 focus trap (P0)**, **default motion ignores OS reduced-motion (P1, below)**, no focus management on route change, duplicate SVG tab stops, `/field` heading pollution, `aria-current` misuse, sub-44px terminal targets, 1px terminal focus outline, reticle cursor replacement in OFF, SVG diagram text ≈5px effective on phones (mitigated by tables/buttons).

| ID | Sev | Finding | Evidence |
|---|---|---|---|
| X-1 | **P1** | Default preference `"normal"` ignores OS `prefers-reduced-motion` for all JS/WebGL animation; MotionToggle buried in INDEX overlay | `field-provider.tsx:68-83` (manager-verified) |
| X-2 | P1 | No focus to `<main>`/h1 on client route change (focus drops to body) | `ExperienceTransition.tsx:102` |
| X-3 | P2 | Duplicate tab stops (SVG + buttons ×2 instruments; LiquidAnnotations) | as cited |
| X-4 | P2 | `/field` sr-only h2 pollution; ResearchIndex `aria-current` misuse | as cited |

## 7. Performance (Agent F — code-derived, unmeasured)

Good bones: zero raster images, fonts 130KB, CV 30KB, demand frameloop, DPR caps. Risks: only 2 `next/dynamic` boundaries; full ECharts (upstream file 3.7MB unminified — indicator only); static anime.js in layout chain; three.js chunk on profile/contact decorative pages; perpetual `ScrollProbe` rAF reading scrollHeight every frame. **No build was run in audit — First Load JS unmeasured.** Tests: typecheck clean, lint clean, 47/47 pass (38s; `matchMedia` mock always false → reduced-motion branches untested).

## 8. Routing & reliability

All 11 production routes 200 with real SSR content; unknown paths 404 correctly; `/motion-lab` noindex. Direct entry, deep links, sitemap/robots/OG endpoints work (but see A-F1 canonical host). Experience switching inconsistent: selector/index use 960ms overlay, header plain links instant. Selector writes "last entered" before cancelable transition (can name a world never entered).

## 9. Security observations

No secrets in repo; SRI enabled (`next.config.ts:61-65`); Terminal is whitelist-only (no eval/fetch/shell), history in localStorage with try/catch. Note: portfolio repo lives at `bruhpika-arch/the-field-portfolio`; `bruhpika/the-field-portfolio` is 404 (spec's stated URL is dead — production correctly doesn't link it). No `.env` values beyond documented public contact email/site URL.

## 10. Prioritised remediation plan

**Wave 0 (manager, docs):** this report + `CONTENT_AUDIT.md`. **Wave 1 (manager):** A-F1 canonical, X-1 motion default, C-1–C-4 content labels. **Wave 2 (parallel ×4, exclusive file ownership):** Lab charts/specimen/diagrams (L-1…L-7) · Terminal a11y/help (T-01…T-04) · Editorial print/anatomy (E-1…E-6) · Field fallback/camera/headings (F-02…F-05, X-3/X-4 field parts). **F-01 decision** gates the Field wave. **Wave 3:** build, tests, browser QA (desktop/tablet/mobile, keyboard, reduced-motion, WebGL-off), screenshots, reports.
