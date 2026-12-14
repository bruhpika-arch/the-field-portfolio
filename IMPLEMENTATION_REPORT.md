# IMPLEMENTATION_REPORT — Deep Audit & Refinement Sprint

**Branch:** `feat/portfolio-deep-audit-sprint` · **Base:** `main` @ `8cfc1d8` · **Production:** untouched (no deploy without approval)

## What was broken (audit headline)

- Lab chart could latch forever on "Preparing chart…" (reproduced cold direct-entry).
- Editorial print/PDF illegible (frost-on-white) and silently dropped Methodology & Limitations.
- Terminal trapped keyboard focus (every Tab swallowed).
- Default motion ignored OS `prefers-reduced-motion` for JS/WebGL animation.
- Production canonical/OG/sitemap pointed at a Vercel preview hostname.
- ParaLLM benchmark reported best-arm-only without uncertainty; version status stale (V2.5 missing).
- Thermal diagrams manufactured contour fields, mis-axed nodes; ParaLLM/ChemE diagrams reordered/conflated documented stages.
- 755-line 3D station apparatus mounted but never visible; camera flew behind opaque traverse.

## What was improved (by area)

**Wave 1 — manager:** canonical `siteUrl` single-sourced to production domain (`src/data/site.ts`; layout/sitemap/robots import it); motion default `auto` + `preferenceHydrated` exposed; ParaLLM benchmark with ±std, all-37 basis, ±260-char probe-window caveat, real-BM25 arm (0.573); status → v0.2.0b1/V2.5-closed-unmet gating V2.6; thermal literals interpolated from `materials[]`; evidence edges re-directed to canonical order; `PhaseReadout` `aria-current` on `<p>` anchors removed.

**Lab (Agent C):** `ThermalChart` rewritten on direct `echarts/core` (Bar/Grid/Tooltip/SVG) with bounded pending→ready|failed machine (IO/600ms/visibility trigger, 6s deadline → table + failure note), ErrorBoundary, fixed `yAxis.max` per dataset, unit-suffixed labels, provenance-kind badge. Contour ellipses deleted; vertical 20-node column; all callouts derived from data. EvidenceNetwork in canonical order with rendered edge labels, single control set. KnowledgeEngine split build-time vs query-time, 6 strata. Single Lab state owner (`LabBench`). Inspector focus-on-slug-change + close focus-return, mobile Expand collapse. Thermal Fo/cooling labels corrected to upstream table with inconsistency flagged; blended-anodes unavailable card added.

**Terminal (Agent E):** Tab only consumed when completion changes value; Shift+Tab untouched; Escape blurs out. `help` renders all args; unified topics. Boot SR announcement; stick-to-bottom autoscroll; draft-stash history + dedupe; site-reduced smooth-scroll off. Keyboard-operable aperture slider (`role=slider` + arrow keys + live readout). Honest dynamic labels, 44px targets, 2px focus outline.

**Editorial (Agent D):** full print stylesheet (ink-on-white, details expanded, URL expansion, chart table kept, pt type, page-break rules); Problem standfirst; split Approach/Limitations disclosures with stage lists; closing status lines derived from existing caveats; hierarchy caps restored (≤56px invariant); TOC ids + deep links; §2 depth restored; mobile figure-before-links order; parameterised PrintControl in colophon.

**Field (owner decision: atmospheric-only):** StationApparatus unmounted (file retained, documented, `stationOffset` kept for motion imports); camera retimed WP0→WP1, station flights deleted; dead tweens/hit-plane removed; OFF renders regenerated 2-band fallback (was blank/stale); reduced camera frozen at WP0; arrival watchdog + scroll-finish; sr-only h2s demoted to `<p>`; single cached WebGL probe; ticker occlusion-gated.

## Deliberately left unchanged

- All four worlds' visual identities, routes, palette, typography, DOM-content-outside-canvas architecture.
- ChemE 763/774 both figures with unresolved caveat (evidence genuinely ambiguous).
- Battery Aging project kept separate + caveated (unverifiable from repo/shipped CV).
- Surname "Kenkari" (upstream Kenkary conflict unresolved — owner confirmation needed).
- `StationApparatus.tsx` file retained unmounted for possible future `/research` mount.

## Research claims verification status

Verified against upstream `main` READMEs + `BENCHMARK_RESULTS.md` (see `CONTENT_AUDIT.md`): ParaLLM design/benchmark (now with ± and BM25 arm), ChemE architecture/counts/GGUF sizes, thermal properties/throttle examples/scenarios. **No data fabricated; no numbers invented.** Unresolved: 763-vs-774 correct count; Fo=0.4 upstream inconsistency (now flagged in UI, recomputed 0.025/0.035 shown); Battery Aging CV-only; HF listing README-attested only; surname spelling.

## Visualisations using illustrative data

- Lab/inspector cross-section: schematic geometry only (labelled); no contours anymore. Node column is schematic spacing.
- Thermal bars: documented properties / documented example console output (badged in-frame) — not measurements.
- KnowledgeEngine ±angle dial + probe: illustrative UI controls (labelled).
- No T–t curves, spatial fields, blend series, or forced-cooling onsets drawn — unavailable states shown instead.

## Tests executed

- `npm run typecheck` — **pass** (whole repo).
- `npm run lint` — **pass** (1 initial error in terminal boot announcement fixed by render-derivation).
- `npm run test` — **76/76 pass, 12 files** (was 47/47; +29: terminal regression/help/focus tests, editorial anatomy/print tests, lab chart latch/fixed-scale/failure tests).
- `npm run build` — **pass**, 18 routes prerendered. Bundle: three.js chunk 1.05MB (lazy, scene routes only); modular ECharts 516KB raw (was ~1.1MB full build); total JS 2.58MB across chunks.
- **Browser QA (headless Chromium, local prod build :3109):** all 11 routes 200; `/lab` direct entry → charts render, 0 "Preparing", 0 console errors, tables present; `/terminal` Tab from input → Run button (escapes), Shift+Tab returns, `help` lists args; `/editorial` print-media → ink-on-white, details `display:block`, body white; `/research/battery-thermal` inspector → no pending chart, tabs mount; `/field` canvas mounts, only 2 real h2s; OS reduced-motion emulation → `data-motion=reduced` (X-1 fix verified); canonical = `https://the-field-portfolio.vercel.app/contact`. Screenshots: `docs/screenshots/qa-*.png` (home, field, editorial desktop/mobile/print, lab, inspector, terminal desktop/mobile).

## Tests failed / not done

- No test failures remain. Not exercised: real screen readers (NVDA/VoiceOver), full keyboard-only journey beyond terminal Tab checks, WebGL-disabled fallback screenshot, tablet viewport (860–1100px band), print pagination beyond first-page media emulation, back/forward + refresh deep-link scripted pass (routes verified via direct goto only), Lighthouse budgets (no analyser run).
- Playwright MCP unavailable in env (needs `/opt/google/chrome`); QA ran via installed headless Chromium shell with same checks.

## Unresolved issues / next phase

1. F-01 follow-up: `StationCarousel`/`TunnelTransition`/`DisintegrationBurst` still key off `stationOffset` (harmless, unmounted contexts); retire when/if stations return.
2. A-F2: motion-bus phase still advances only in WebGL ticker (stale rail label on scene-less routes in FULL mode) — documented, not fixed this sprint.
3. A-F8/F9/F12–F18, X-2 route-change focus to `<main>`, X-3 duplicate tab stops in LiquidAnnotations, bundle splitting (anime.js static in layout chain, three on profile/contact, ScrollProbe rAF) — measured, deferred.
4. ECharts subpath `@ts-expect-error` declarations (echarts 6.1 lacks types) — revisit on echarts upgrade.
5. ChemE status line in Editorial derives from chunk-caveat (honest but terse); a dedicated `status` data field would read better.
6. Production deploy pending owner approval (`NEXT_PUBLIC_SITE_URL` env optional now — code fallback is the production domain).

## Git references

- `a72a83c` docs(audit): deep audit + content audit
- Implementation commits on `feat/portfolio-deep-audit-sprint` (see `git log`): wave-1 canonical/motion/content, Lab, Terminal, Editorial, Field, QA evidence.
