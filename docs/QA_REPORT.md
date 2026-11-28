# THE FIELD — QA / Performance Review

**Reviewer:** QA / Performance reviewer (read-only). **Date:** 2026-11-28.
**Scope:** all 7 product routes plus sitemap/robots/icon/OG endpoints, `src/**`, `tests/**`, configs and docs. No implementation files were modified; fixes below are suggestions for the manager.

## Checks run and results

| Check | Result |
|---|---|
| `npm run check` (typecheck → lint → 9 Vitest tests → production build) | **PASS**. `tsc --noEmit` clean; ESLint clean; 9/9 tests pass; Turbopack build compiled; 13 static routes generated (`/`, `/_not-found`, `/contact`, `/icon.svg`, `/opengraph-image`, `/profile`, `/research`, 3 SSG project routes, `/robots.txt`, `/sitemap.xml`). Vite config-loader warning only (non-blocking). |
| Direct URL loads (`curl` to running production server on :3000) | **PASS**. All 7 routes and all 4 utility endpoints return 200; unknown path returns 404. Key markers present: home identity/CTA; research index; `94.6%` + “No experimental validation is claimed” on ParaLLM; `763 validated chunks` + `774 Domain Chunks` on ChemE-LLM; `72.34` + `Data unavailable` on thermal; `8.37` + professional email on profile; `mailto:` + external links on contact; sitemap/robots entries. |
| External links | GitHub repos (3), docs site, Hugging Face collection and GitHub profile all return **200**. LinkedIn URL returns **999** (LinkedIn anti-bot response to `curl`, not a broken link); URL matches the value documented in `docs/RESEARCH_DATA.md`. |
| Browser smoke (Playwright Chromium 1255, headless; desktop 1440×900 and mobile 390×844) | **PASS**. No console errors or page errors on any of the 7 routes; no horizontal document overflow at either size. Real WebGL: 1 canvas, no errors. |
| Browser interactions | **PASS**. Skip link is first tab stop; visible 2px focus ring on tabs; inspector tab click, ArrowRight/Home/End roving focus, expand toggle, `/` index open + Escape close, prev/next/close client navigation, thermal metric switch with SVG chart + data table, `<details>` keyboard open, print control, and motion toggle (`html[data-motion="reduced"]`, `aria-pressed=true`) all behaved correctly. |
| Reduced motion | **PASS**. With `reducedMotion: 'reduce'`, `html[data-motion="reduced"]` is set and the calibration overlay is suppressed. CSS media query also zeroes transitions/animations. |
| WebGL fallback | **PASS**. With `getContext('webgl*')` stubbed to return null, `/research` renders exactly 1 static `[data-scene-fallback]`, 0 canvases, with no page errors. |
| Scientific cross-check | Fetched upstream READMEs (default branch) and `docs/BENCHMARK_RESULTS.md`; figures and caveats match (details in verdict below). |
| Secret / privacy scan | `src`, `docs`, `README.md`, `tests`, `.env.example` scanned for credentials, API keys, roll number, phone and student email: none found. `.env.example` contains only public defaults. |

## Findings

### Critical

None.

### Major

**M1 — Instrument label text fails WCAG AA contrast.**
`src/app/globals.css:23` defines `--field-ink-faint: color-mix(in srgb, var(--alloy) 50%, transparent)`. Composited over `--void` this is roughly `#5a6568` (**3.02–3.19:1** measured in Chromium and by calculation) and over `--graphite` roughly `#616d71` (~3.07:1), below the **4.5:1** requirement for normal text. It is used at 10–11px for, among others, `.field-rail__label` (`globals.css:580`), `.field-rail__shortcut-index` (`:653`), `.field-index__number` (`:802`), `.field-index__path` (`:823`), `.field-page__meta-row dt` (`:957`), `.field-record-block__index` (`:984`), `.field-exp__index` (`:1073`), `.field-work-item__index` (`:1233`), `.field-channel__address-label` (`:1430`) and `.field-channel__meta-row dt` (`:1475`).
**Suggested fix:** raise the mix to at least 70% alloy (≈5.1:1 on void, ≈4.7:1 on graphite) or reuse `--field-ink-muted` (5.6:1) for these small labels; keep the "faint" character via size/letter-spacing rather than alpha.

### Minor

**m1 — Duplicated document titles on two routes.** `src/app/profile/page.tsx:6` sets `title: "Operator Record — THE FIELD"` and `src/app/contact/page.tsx:6` sets `title: "Open Channel — THE FIELD"`, while the root template in `src/app/layout.tsx:17` appends `— THE FIELD`. Browser titles render as `Operator Record — THE FIELD — THE FIELD` (same for contact). **Fix:** drop the suffix from both page titles, or use `{ absolute: "…" }` when the full string is intentional.

**m2 — `aria-label` on generic containers is not reliably exposed.** `src/components/shell/LowerRail.tsx:21` (`div.field-rail`), `src/components/inspector/SpatialInspector.tsx:311` (visualizer `div`), `src/components/research/ResearchIndex.tsx:31` (`div.apparatusGrid`) and `src/components/research/EvidenceNetwork.tsx:62` (`div.networkPath`) put `aria-label` on elements with no ARIA role. **Fix:** add `role="group"`/`role="region"`, or use a labelled `<section>`/`<nav>` with a visible or sr-only heading. (`ThermalChart` correctly forwards `role="img"`/`aria-label` to the ECharts wrapper, and all real buttons/links are labelled.)

**m3 — Declared-but-unused dependencies / documentation drift.** `animejs` (`package.json:18`) and `jest-axe` (`package.json:37`) have no imports anywhere in `src/` or `tests/`; `README.md:45` claims custom GLSL (none present) and `README.md:48` claims ESLint 10 and jest-axe, while `package.json:35` pins ESLint 9.39.5 (correctly, per `docs/AGENT_DECISIONS.md:36`). `README.md:123` calls `/contact` a “Signal archive” although the UI is an open channel. **Fix:** either remove the unused packages or implement the intended interface animation/axe test, and align README claims with the shipped stack.

**m4 — All inspector tab panels mount eagerly.** `src/components/inspector/SpatialInspector.tsx:362–374` renders every panel (including the dynamically imported ECharts chart) and hides inactive ones with `hidden`. This adds avoidable initial JS/DOM work on every project route. **Fix:** render only the active panel, or lazily mount each visualizer on first activation while keeping `aria-controls`/`role="tabpanel"` intact.

**m5 — Demand-rendered canvas still redraws continuously in full-motion mode.** `src/components/scene/CanvasScene.tsx:15–35` uses `frameloop="demand"` but `DemandTicker` invalidates every ~32 ms whenever `motion === "full"`, i.e. ~30 fps even when idle; reduced motion correctly stops the ticker. Particle counts, DPR caps (1–2 / 1–1.5 / 1–1.25) and reduced contour lines per tier are implemented as budgeted. **Fix (optional):** pause the ticker when the canvas is off-screen or when no ambient drift is desired; GSAP already invalidates during camera/assembly tweens.

## Scientific-integrity verdict

**PASS.** No fabricated metric, dataset, result or link was found.

- **PARALLM:** `src/data/parallm.ts`, `src/data/projects.ts` and the inspector render v0.1.0-beta.1 / v0.2-in-progress, deterministic decision paths, the V2.6 “not started” label, and the exact caveat “no experimental validation is claimed”. The 37-item / six-document / three-repeat benchmark with 94.6% value extraction and 92.8% provenance matches upstream `docs/BENCHMARK_RESULTS.md` (oracle-located arm, mean ± std 0.946 ± 0.022 / 0.928 ± 0.026; the ± value is simply not displayed). The “supplied evidence windows, not end-to-end retrieval” caveat is present in DOM text on the Results/Evidence tabs. `Unavailable` markers are used for the unsupplied parameter name/unit.
- **ChemE-LLM:** 763 validated chunks (DWSIM 296, MATLAB 461+), ~5,300 SFT pairs, QLoRA/Phi-3-mini, ChromaDB + all-MiniLM-L6-v2, Phase 5 complete and the four GGUF sizes all match the upstream README/HF collection. The conflicting “774 Domain Chunks” is published with an explicit unresolved-discrepancy note. No recorded query is invented; a labelled `DataUnavailable` is shown. The site makes no live-LLM claim.
- **Thermal:** material properties, N=20/dz=0.4211 mm/dt=0.001892 s/Fo=0.4, heat load and the two console throttle results (72.34 s / 45.01 °C, 58.12 s / 45.03 °C at h = 2.5) match the upstream README. Plots use only committed, provenance-bearing datasets in `src/data/thermal.ts`, each with a data table and caption; temperature-vs-time, spatial field and forced-cooling onset render as `DataUnavailable`. Repository example output is consistently labelled as not experimental data. The placeholder Zenodo DOI is omitted. The separate battery-aging project is not conflated.
- All critical facts are real DOM text outside the canvas; the 3D layer is decorative.

## Privacy verdict

**PASS.** No roll number, personal phone number or student email appears in any source, doc, test, config or published page; the integrity test in `tests/integrity.test.ts` enforces this. Only the professional Gmail address (`harshithkenkary@gmail.com`, also env-overridable via `NEXT_PUBLIC_CONTACT_EMAIL`), the GitHub profile and the CV LinkedIn URL are published. No credentials or private keys were found; `.env.example` contains public defaults only. Note: the working tree has uncommitted/untracked files, so the manager should repeat the secret scan on the final staged diff before pushing.

## Recommendation

**Conditional GO.** No critical or blocking functional defects: all routes load directly, interactions work, console is clean, WebGL/reduced-motion fallbacks work, and the scientific and privacy audits pass. Fix **M1** (contrast) before public launch to meet the WCAG AA claim in `README.md`; the minor items can be addressed in a follow-up pass.

## Manager remediation (applied after this review)

| Finding | Action | Verification |
|---|---|---|
| M1 — faint label contrast | `--field-ink-faint` alloy mix raised from 50% to 72% in `src/app/globals.css` | Chromium computed style composites to rgb(124,138,141) over Void; measured contrast **5.35:1** (AA pass) |
| m1 — duplicated titles | Removed `— THE FIELD` suffix from `/profile` and `/contact` metadata | Root template now supplies the single suffix |
| m2 — aria-label on generic containers | Added `role="group"` to status rail, visualizer, apparatus grid and evidence path | No behaviour change; labels now exposed |
| m3 — unused deps / README drift | Removed unused `jest-axe`; wired `animejs` to the calibration scan (CSS keyframes removed so one system owns the property); corrected README stack/route wording | `npm install` clean; `npm run check` passes |
| m4 / m5 — optional performance items | Deferred; tab panels are hidden (not removed) to preserve focus behaviour, and the demand ticker keeps ambient motion intentional | Tracked as follow-ups, not launch blockers |

Re-ran `npm run check` after remediation: typecheck, ESLint, 9/9 tests and production build all pass; 13 routes generated; browser console clean.

## Post-delivery CV artifact (owner-supplied source)

The owner supplied the LaTeX CV source after the initial delivery. It was **not** committed. A sanitized
one-page PDF was generated from the `/profile` print view with headless Chromium and committed at
`public/cv/harshith-bhardwaz-kenkari-cv.pdf`. Verified: HTTP 200, valid PDF, extracted text contains the
expected education/experience/contact content and **no** roll number, phone number, student email or
"WEB CV / PRINT VIEW" label. A download link was added to the visible web CV and hidden in print.
