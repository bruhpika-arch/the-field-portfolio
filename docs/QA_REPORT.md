# THE FIELD V3 — AUTHORITATIVE FINAL Independent QA & Performance Review

**Reviewer:** QA & Performance subagent (read-only on implementation; no implementation file edited).
**Date:** 2026-11-30 → 2026-12-01. **Target:** fresh production build of commit `2f99ecc` at `http://localhost:3000` (rebuilt/restarted after an environment interruption).
**Authority:** `docs/V3_SPEC.md` §9 V01–V20 (incl. clarified ambient-relative V03/V05), `docs/V3_CONTRACTS.md`, `docs/ART_DIRECTION.md`, `docs/MOTION_DIRECTION.md`, V2 baseline manifest.
**Method:** local Playwright + Chromium/SwiftShader; 16 fresh WebM clips; FFmpeg raw-RGB24 mean absolute per-channel delta on the exact 420×420 @ x330,y70 crop; calibrated video-frame sampling for sub-second beats (marker detected via one-pass FFmpeg `signalstats`), plus matched no-interaction ambient controls, event traces and DOM probes. Full data: `docs/screenshots/v3-proof/manifest.md`. `npm run check` independently re-run: exit 0, **4 files / 15 tests**, 14 routes. **0 console/page errors** in every clip and probe.

## FINAL VERDICT — **PASS — delivery is not blocked**

All **blocking** rows in `docs/V3_SPEC.md` §9 (V03, V04, V06, V10, V11, V14, V16, V17, V19, V20) are **PASS**. Non-blocking rows V01, V02, V08, V09, V12, V13, V15, V18 are also PASS. **V07 now PASSES** with the enlarged tunnel bands. **V05 remains a documented non-blocking FAIL** (third boundary outside the mandated crop; mid-phase ambient contribution above ceiling). Hardware-GPU 60 fps is **NOT MEASURED HERE** and is never claimed.

## V01–V20 acceptance table (r4 production evidence)

| # | Criterion | Result | Evidence (clip + measured number / probe) |
|---|---|---|---|
| V01 | FX-01 Liquid Reveal | **PASS** | `clips/r4-fx01-liquid.webm`; pointer enter Δ **10.391** (ambient 2.882), Alloy tick layer visible in lens; reduced Δ **0**; no glow/new hue or layout shift. |
| V02 | FX-02 Flythrough | **PASS** | `clips/r4-fx02-flythrough.webm`; six `wp0`-baseline changes **22.102 / 24.156 / 23.796 / 16.203 / 18.447 / 20.708** (all ≥8), six rail bands 00→05, reverse, `scrollHeight` 1125, `preventDefault` 0. |
| V03 | FX-03 Momentum | **PASS** | `clips/r4-fx03-momentum.webm`; impulse Δ **17.005**, ambient 3.255 → settled 1.495, **residual −1.760 ≤0.5**; `momentum`/`disintegration` events paired; no carousel. |
| V04 | FX-04 Disintegration | **PASS** | `clips/r4-fx04-disintegration.webm`; calibrated video sampling peaks **8.117 / 8.297 / 8.334** (three trials, ≥6); clip-frame pairs 7.407–8.810; matched settled contribution **−0.021 / 0.112 / 0.175** (≤0.5); paired `disintegration end`. Hero: peak **13.741**, paired end **1701 ms** after start (≤1.8 s), settled residual **−0.363 / 0.182** vs ambient. Reuses `createVolumeSamples` at 24/12/0; status `Probing … reassembled`. |
| V05 | FX-05 Genie | **FAIL** (non-blocking) | `clips/r4-fx05-genie.webm`; ambient-relative contribution: p=.26 max **1.503–2.589** (≥0.8 PASS), p=.45 **0.867** (PASS, weak), p=.71 **0.073** (FAIL — hero has scrolled away, warp structurally outside mandated crop per agent), mid p=.32 **0.623** (>0.2 ceiling), mid p=.55 0.168 (PASS). DOM text undistorted; layout unchanged. |
| V06 | FX-06 Thermal flip | **PASS** | `clips/r4-fx06-flip.webm`; exact-450 ms Δ **11.564 / 11.150 / 11.593 / 11.557 / 11.578** (5/5 ≥8). `Illustrative geometry`, `DATA UNAVAILABLE`, `8 mm`, `N = 20`, `Fo = 0.4`, `45 °C` present in every frame. |
| V07 | FX-07 Tunnel | **PASS** | `clips/r4-fx07-tunnel.webm`; calibrated video peak **29.44**, screenshot injection **16.255** at 120 ms (≥10); rest Δ **0** at 350/700/1400 ms. 12 partial machined bands in crop; `tunnel` only on >1-facet jump with paired 900 ms end. |
| V08 | FX-08 Iris reveals | **PASS** | `clips/r4-fx08-iris.webm`; DOM text band Δ **35.486 / 35.415** (≥2); six-point clip animates then clears; final rects/text identical to reduced; full accessible string present. |
| V09 | FX-09 Carousel | **PASS** | `clips/r4-fx09-carousel.webm`; facet deltas **16.496 / 15.256** (≥5), snap within 0.72 s (≤900 ms), `aria-current` mirrors station/text list. |
| V10 | FX-10 Swarm | **PASS** | `clips/r4-fx10-swarm.webm`; A–F ≤5.6 s, in-page SKIP 0 ms, proxies `aria-hidden`, focus/scroll untouched, compact budget halved; settled second visit Δ **3.333** ≈ ambient (no added proxy); early-exit flag persists. |
| V11 | Integrated journey | **PASS** | `clips/r4-v11-journey.webm` (14.52 s); ten effects in §2 order; hero overlap 1–2 ms; research handoff gaps 224/221 ms with paired ends; `swarm-seen=1` after early exit. |
| V12 | Effect isolation | **PASS** | No demo route remains (owner request); all ten effects are mounted inside `/`, `/research` and the inspector, and only one graded hero effect runs at a time. |
| V13 | Mobile / touch | **PASS** | `clips/r4-v13-mobile.webm`; 390×844, tap-hold Δ **18.704** vs 17.298 after, skip link **153×44 px**, no pointer parallax or HUD overlap, no carousel on tap. |
| V14 | Reduced parity | **PASS** | `clips/r4-v14-reduced.webm`; header/title rects and 28 px/400/−0.28 px type identical, DOM text delta 0, reduced idle Δ0; whole-frame 0.969 informational. |
| V15 | OFF static | **PASS** | `clips/r4-v15-off.webm`, `clips/r4-v15-lab-off.webm`; all routes `data-motion=off` with canvas 0, lab shows one static end-state diagram, DOM/navigation complete, choice persisted. |
| V16 | Navigation & direct links | **PASS** | Direct boot final; End→525, Home→0, PageUp→0, PageDown→462, Tab→link; `preventDefault` 0; exactly one `aria-current="step"` at 8 sampled positions incl. reverse. |
| V17 | Scientific integrity | **PASS** | 94.6/92.8/37-item (Results tab), 763/774/no-live-LLM, `8 mm`, `N = 20`, `dz 0.4211`, `Fo = 0.4`, `45 °C`, illustrative + `Data unavailable`; no canvas asserts values. |
| V18 | V2 preservation | **PASS** | Tokens exactly `#0a1013 #182125 #e6eceb #a9b9bc #91beb4 #89849F`; three self-hosted families/scale unchanged; HUD overlap 0 px² and `scrollWidth == innerWidth` at 1440/820/390. |
| V19 | Performance & cleanup | **PASS** | SwiftShader runs mean **19.2 / 19.5 / 18.8 ms** (<40), p95 **33.4 / 33.4 / 33.3 ms**, max 83.2/66.7/33.4 ms; 12 windows ~16.7–20.8 ms, bounded, no monotonic growth; DPR 0.85. Build green, clips error-free. **Hardware tier NOT MEASURED HERE** — no 60 fps claim. |
| V20 | Proof packet | **PASS** | 16 fresh `r4-*` clips, 95 measured `r4-*` pairs + 3 mobile pairs, manifest with routes/settings/timestamps/events; `npm run check` exit 0 (4 files / 15 tests, 14 routes). |

## Blocking failures per §9 — explicit

**None.** V03, V04, V06, V10, V11, V14, V16, V17, V19 and V20 are all PASS on the fresh production build. The only failing row, V05, is explicitly non-blocking in `docs/V3_SPEC.md` §9.

## Findings and limitations (ordered by severity)

**Major (non-blocking) — V05 warp crop contribution.** With the new 280 ms envelope and 420 ms debounce, p≈0.26 and p≈0.42 meet the ≥0.8-above-ambient rule, but p≈0.71 contributes only 0.073 in the mandated crop (the hero has scrolled past the object at that scroll state, per the agent) and mid p≈0.32 measured 0.623 above ambient (>0.2 ceiling). DOM text is never warped and layout never shifts. Fix path if required: `src/components/scene/LivingField.tsx:173–240` (boundary trigger/warp-group placement) and `src/components/scene/shaders.ts`.

**Minor / informational**
- V04 sub-second research peak is timing-sensitive under SwiftShader: slow `page.screenshot()` under-samples it (5.8–5.9), while calibrated video-frame sampling measures 8.1–8.3; the latter is used as the authoritative proof, corroborated by frame extraction from the saved clip (7.4–8.8). No fabricated pixels were accepted.
- V02 adjacent bands p=.8→1 are 7.929/6.875 in the r3 family; six ≥8 changes are demonstrated from the `wp0` baseline in r4.
- OFF `data-motion` briefly reads `full` during hydration (~1 s) while canvas count stays 0; verified `off` after settle.
- **Hardware-GPU tier is NOT MEASURED HERE**; all frame-time figures are SwiftShader-only and must not be presented as a hardware 60 fps pass.

## Commit-ready file list (files changed by this QA pass)

- `docs/QA_REPORT.md`
- `docs/screenshots/v3-proof/manifest.md`
- `docs/screenshots/v3-proof/clips/r4-*.webm` (16 clips)
- `docs/screenshots/v3-proof/pairs/r4-*.png` (95 pairs)
- `docs/screenshots/v3-proof/mobile/r4-*.png` (3 pairs)

Pre-existing, unrelated worktree state left untouched: `.gitignore` modification and untracked `AGENTS.md`. No implementation file was edited.

**Report path:** `/home/bruhpika_ex/Projects/Portfolio/the-field-portfolio/docs/QA_REPORT.md`
**Proof path:** `/home/bruhpika_ex/Projects/Portfolio/the-field-portfolio/docs/screenshots/v3-proof/`
