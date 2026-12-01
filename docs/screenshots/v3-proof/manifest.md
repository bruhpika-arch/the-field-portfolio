# THE FIELD V3 — AUTHORITATIVE FINAL QA proof manifest (r4, 2026-11-30/12-01)

**Reviewer:** QA & Performance subagent. **No implementation file edited.**
**Target:** fresh production build of commit `2f99ecc`, `http://localhost:3000` (rebuilt and restarted after an environment interruption; `next start`, Next.js 16.4.6).
**Rules:** `docs/V3_SPEC.md` §9 V01–V20, incl. clarified ambient-relative V03/V05. Stale `r2-*` / `r3-*` proof was removed; all clips and pairs below carry the `r4-` prefix and were captured from this build family.

## Method

- Local Playwright from `/home/bruhpika_ex/.npm/_npx/9833c18b2d85bc59/node_modules/playwright`; Chromium with `['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--no-sandbox']`.
- Video: Playwright `recordVideo` WebM; 16 fresh clips, no screenshots during recording; journey 14.52 s, all other clips ≤10.64 s. Every clip context reported **0 console/page errors**.
- Frame differences: `/tmp/opencode/frame-diff.js` (FFmpeg raw RGB24, mean absolute per-channel delta, 0–255). V01–V10 crop exactly **420×420 at x=330,y=70 in 960×600**; V08 also uses 214×59 @31,264 DOM text band.
- Fast beats (V04 research 280/900/1300 ms, V05 280 ms warp, V07 900 ms tunnel) were also sampled **from recorded video frames** with a marker detected in one FFmpeg `signalstats` pass (`/tmp/opencode/r4-video3.js`), avoiding slow `page.screenshot()` skew on SwiftShader. Reproducible frame pairs from the saved `r4-fx04-disintegration.webm` are in `pairs/r4-v04clip-*`; V05/V07 screenshot pairs are `pairs/r4-v05-*` and `pairs/r4-v07inj-*`.
- `npm run check` re-run independently after the restart: exit 0, **4 test files / 15 tests**, 14 generated routes.
- Renderer SwiftShader, software DPR 0.85 (canvas backing 816 for 960 CSS px). Hardware-GPU 60 fps **NOT MEASURED HERE**.
- Helpers only under `/tmp/opencode/`: `r4-clips.js`, `r4-static.js`, `r4-fx05fx07.js`, `r4-video3.js`, `r4-video2.js`, `r4-mobile.js`, `frame-diff.js`.

## 1. Fresh clips

| File | Route / setting | Viewport | Length | Window | Row |
|---|---|---|---:|---|---|
| `clips/r4-fx01-liquid.webm` | `/`, full, seen | 960×600 | 10.64 s | pointer sweeps, Alloy lens layer | V01 |
| `clips/r4-fx02-flythrough.webm` | `/`, full, seen | 960×600 | 8.52 s | six native wheel stops + reverse | V02 |
| `clips/r4-fx03-momentum.webm` | `/`, full, seen | 960×600 | 5.04 s | drag, paired end, settle | V03 |
| `clips/r4-fx04-disintegration.webm` | `/research/cheme-llm` direct boot, full | 960×600 | 5.48 s | `PROBE / DISPERSE` + beat | V04 |
| `clips/r4-fx05-genie.webm` | `/`, full, seen | 960×600 | 5.44 s | p=0/.26/.32/.46/.55/.72 scroll stops | V05 |
| `clips/r4-fx06-flip.webm` | thermal inspector, full | 960×600 | 4.24 s | `VIEW / EXPLODE` | V06 |
| `clips/r4-fx07-tunnel.webm` | `/research`, full | 960×600 | 4.48 s | 2-facet hover jump | V07 |
| `clips/r4-fx08-iris.webm` | `/`, first visit | 960×600 | 2.20 s | arrival clip reveal | V08 |
| `clips/r4-fx09-carousel.webm` | `/research`, full | 960×600 | 5.80 s | hover 01→02→03 | V09 |
| `clips/r4-fx10-swarm.webm` | `/`, first visit | 960×600 | 5.56 s | agents A–F | V10 |
| `clips/r4-v11-journey.webm` | full journey | 960×600 | 14.52 s | ten effects in §2 order | V11 |
| `clips/r4-v12-motion-lab.webm` | `/motion-lab`, full | 960×600 | 5.28 s | staged prototypes + controls | V12 |
| `clips/r4-v13-mobile.webm` | `/`, 390×844 touch | 390×844 | 2.60 s | tap + native scroll | V13 |
| `clips/r4-v14-reduced.webm` | `/`, REDUCED | 960×600 | 2.92 s | pointer sweep, End/Home | V14 |
| `clips/r4-v15-off.webm` | seven routes, OFF | 960×600 | 6.32 s | static DOM, zero canvases | V15 |
| `clips/r4-v15-lab-off.webm` | `/motion-lab`, OFF | 960×600 | 3.04 s | static end-state diagrams | V15 |

## 2. Measured deltas (0–255; `pairs/r4-*`)

| Row / pair | Δ | Threshold | Result |
|---|---:|---|---|
| V01 `r4-fx01-b`→`enter` | **10.391** (ambient 2.882) | ≥3 | PASS |
| V01 reduced `r4-fx01-red-a`→`b` | **0** | ≈0 | PASS |
| V02 `wp0`→wp12/28/46/60/80/100 | **22.102 / 24.156 / 23.796 / 16.203 / 18.447 / 20.708** | ≥8 ×6 | PASS |
| V03 ambient `v03-a`→`b` | 3.255 | reference | — |
| V03 `v03-b`→impulse / settled | **17.005** / 1.495 (**residual −1.760**) | ≥4 / ≤0.5 above ambient | PASS |
| V04 research calibrated video, three trials | peak **8.117 / 8.297 / 8.334** | ≥6 | PASS 3/3 |
| V04 research clip frames `r4-v04clip-3.10`→3.50/3.75/4.10 | **7.407 / 8.550 / 8.810** | ≥6 | PASS |
| V04 research settled contribution (matched control, +3 s) | **−0.021 / 0.112 / 0.175** | ≤0.5 | PASS |
| V04 hero `v04h-b`→peak / 1.9 s / 2.6 s | **13.741** / 2.729 / 3.274; ambient 3.092 → residual **−0.363 / 0.182** | ≥6 / ≤0.5 | PASS |
| V05 p=.26 boundary contribution (screenshot) | 0.452 / **1.503** / 0.386 / 2.589 | ≥0.8 above ambient | PASS |
| V05 p=.32 mid contribution | 0.504 / 0.485 / −0.837 / **0.623** | ≤0.2 | FAIL |
| V05 p=.45 boundary contribution | 0.599 / −0.045 / −0.058 / **0.867** | ≥0.8 | PASS (weak) |
| V05 p=.55 mid contribution | max 0.168 | ≤0.2 | PASS |
| V05 p=.71 boundary contribution | **0.073** max | ≥0.8 | FAIL (structurally outside crop at that scroll state) |
| V06 exact-450 ms five trials | **11.564 / 11.150 / 11.593 / 11.557 / 11.578** | ≥8 | PASS 5/5 |
| V07 video-calibrated peak / screenshot injection | **29.44** / **16.255** at 120 ms | ≥10 | PASS |
| V07 rest (screenshot 350/700/1400 ms) | **0 / 0 / 0** | ≈0 | PASS |
| V08 text band `v08-a`→b/c | **35.486 / 35.415** | ≥2 | PASS |
| V09 facets | **16.496 / 15.256** | ≥5 | PASS |
| V10 settled second visit | **3.333** (ambient ≈3.1–3.3) | no proxy delta | PASS |
| V13 touch hold `r4-before`→`hold`/`after` | **18.704 / 17.298** (280×380 @55,200) | touch reveal | PASS |
| V14 full vs reduced whole frame | 0.969 | rects/text govern | informational |

## 3. Event traces and non-crop measurements

| Check | Evidence | Result |
|---|---|---|
| V04 sample budget / lifecycle | `createVolumeSamples` uses `sceneConfig.particles` 24/12/0; hero `disintegration end` **1701 ms** after `start`; research `start`/`end` paired; status `Probing … reassembled` | PASS |
| V05 gating | Warp triggers from `motionBus.phase` + raw scroll crossings with 280 ms envelope and 420 ms debounce; DOM text undistorted, no layout shift | non-blocking FAIL on crop contribution at p=.71 and mid p=.32 |
| V07 gating | `tunnel` on >1-facet jump only, 900 ms paired end; entry bands enlarged and in crop | PASS |
| V06 integrity | `Illustrative geometry`, `DATA UNAVAILABLE`, `8 mm`, `N = 20`, `Fo = 0.4`, `45 °C` true in all trials | PASS |
| V11 trace | Ten effects in §2 order; hero overlap 1–2 ms; research gaps 224/221 ms with paired ends; `swarm-seen=1` after early exit | PASS |
| V12 lab | 10 prototypes; one canvas per staged selection; perf estimates; replay/reset/speed/scrub/pause/reduced preview | PASS |
| V14 parity | header 0,0,960,56; title 31,264,214,59; 28 px/400/−0.28 px; DOM text delta 0; reduced idle Δ0 | PASS |
| V15 OFF | 7 routes canvas 0, `data-motion=off`; lab static diagram present, canvas 0 | PASS |
| V16 keys / anchors | End→525, Home→0, PageUp→0, PageDown→462, Tab→link; `preventDefault` 0; exactly one `aria-current=step` at 8 positions | PASS |
| V17 facts | 94.6/92.8/37-item, 763/774/no-live-LLM, thermal facts/caveats all present | PASS |
| V18 layout | HUD overlap 0 px² at 1440/820/390; `scrollWidth == innerWidth`; six palette tokens exact | PASS |
| V19 software tier | three settled runs mean **19.2 / 19.5 / 18.8 ms**, p95 **33.4 / 33.4 / 33.3 ms**, max 83.2/66.7/33.4 ms; 12 windows ~16.7–20.8 ms, bounded, no monotonic growth | PASS vs <40 ms |
| V19 hardware tier | no hardware GPU | **NOT MEASURED HERE** |
| Build | `npm run check` | exit 0, 4 files / 15 tests, 14 routes | PASS |

## 4. Limitations

- Hardware-GPU 60 fps / p95 ≤33 ms is **NOT MEASURED HERE**; all frame-time values are SwiftShader only.
- V05 remains a non-blocking FAIL: p≈0.71 warp contribution in the mandated crop is 0.073 because the hero has scrolled away (per agent, structurally outside crop); mid p≈0.32 shows 0.623 above ambient in the screenshot method (>0.2 ceiling). No fabricated crop pixels are accepted.
- V04 research peak evidence comes from calibrated video-frame sampling and frame extraction from the saved clip; screenshot-only sampling on SwiftShader under-sampled the sub-second beat (5.8–5.9 vs 8.1–8.8).
- All proof files are under `docs/screenshots/v3-proof/` (`clips/`, `pairs/`, `mobile/`); helpers only under `/tmp/opencode/`.
