# THE FIELD — FINAL Independent QA / Performance Review

**Reviewer:** QA & Performance subagent (read-only on implementation).
**Date:** 2026-11-29 (final pass). **Target:** fresh production build at `http://localhost:3000` (`next start`, Next.js 16.4.6). No implementation file was edited.
**Rules applied:** `docs/MOTION_DIRECTION.md` §9 **as amended** (exact M01 crop, rect/text M04 parity, dual hardware/software M20 budgets, phase `aria-current`), plus `docs/ART_DIRECTION.md` §9 C01–C20, scientific integrity, privacy and 1440/820/390 layouts.
**Method:** local Playwright CLI + Chromium/SwiftShader WebGL; Playwright `recordVideo` WebM; FFmpeg raw-RGB24 mean absolute per-channel delta (0–255); in-page probes for `preventDefault`, `--nav-dot-scale`, `[data-phase]`, `getContext`, DPR and rAF intervals; `npm run check` independently re-run (exit 0, 3 files / 12 tests, 13 routes).
**Proof:** `docs/screenshots/motion/*.webm` (10 clips), `docs/screenshots/motion/pairs/*.png` (65 PNGs incl. fresh `final-*` spot-checks), `docs/screenshots/motion/manifest.md`. Screenshots alone are never accepted as motion proof.

## FINAL VERDICT

**CLEAN PASS — delivery is not blocked.** All M01–M20 pass on the fresh production build under the amended rules, including the previously open M06 `aria-current` mirror. The only remaining item is a documented limitation: the **hardware-GPU tier is NOT MEASURED HERE** (no hardware GPU in this container). The SwiftShader **software tier was measured and passes** its amended budget; no hardware 60 fps claim is made.

## M01–M20 acceptance checklist (final, amended contract)

| # | Criterion | Result | Final evidence |
|---|---|---|---|
| M01 | Motion actually runs | **PASS** | Exact amended crop 420×420 @ x330 y70: fresh `final-m01-0…5` 500 ms pairs **2.996 / 3.884 / 3.315 / 3.589 / 2.594 / 3.646** (6/6 ≥2); earlier 12/12 on same build family **2.455–4.105**; none byte-identical. Reduced idle byte-identical (SHA-256 `8c463a82663a458c`). `home-opening/pointer/scroll.webm`. |
| M02 | Arrival ≤4 s, skippable | **PASS** | Natural handoff 4082 ms from navigation start (≈3.7 s timeline); SKIP click/Enter/Escape 377/283/196 ms; no loader. |
| M03 | DOM not gated on canvas | **PASS** | WebGL stubbed null: 0 canvases, 1 fallback, complete H1/main text on all five 3D routes, 0 page errors. |
| M04 | OS reduced-motion parity | **PASS** (amended rule) | Full vs reduced rects identical (header 0,0,960,56; rail 0,548,960,52; `#field-title` 31,264,214,59; phase 31,575,123,14), type Instrument Serif 28 px/400/−0.28 px identical, `body.innerText` identical (1010 chars → **DOM-text delta 0**). Whole-frame pixel delta 1.034–1.991 is explicitly informational under amended M04. |
| M05 | Manual AUTO/FULL/REDUCED | **PASS** | Three labelled options, `aria-pressed` correct, REDUCED persists through reload, AUTO follows live OS changes. |
| M06 | Six-phase narrative + DOM anchors | **PASS** | Six labels traverse all bands (`PHASE 00/THRESHOLD` → `05/SIGNAL`); six `<h2 id="phase-*">` anchors in reading order. Independent probe on final build (full **and** reduced, 8 positions incl. reverse): **exactly one `aria-current="step"` anchor per band**, `phase-threshold` → `phase-signal` and back; `scrollHeight` 1125 unchanged; **0 console errors**; HUD overlap 0 px² at 1440/820/390. `home-scroll.webm` re-captured. |
| M07 | Velocity energy, no hijack | **PASS** (fresh build) | E≈0.027 at stop → **0.013 @26 ms → 0 @327 ms**, stays 0 to 1.1 s; `preventDefault` **0**, document height **1125→1125**. |
| M08 | Direct links & keyboard | **PASS** | 6 routes boot with no arrival; Home/End/Tab work; no interception or focus stealing. |
| M09 | Ring grammar | **PASS** | A/B/C different axes/periods, GSAP→`useFrame` handoff; no spin/fight in clips. |
| M10 | Beats, planes, sweep, points | **PASS** | `home-opening.webm`: taps, 5° ticks, pulse, field sweep, plane specular passes within 0.12–0.18 alpha. |
| M11 | Pauses / frequency budget | **PASS** | ≤2 beats, ≥300 ms silence, 1.4 s sweep cycles; ticker 928.7 draws/s visible → 0 off-screen. |
| M12 | Environment budget & palette | **PASS** | Software tier DPR 1, reduced filaments; token-only colours; no gradient/blur/bloom; budgets intact. |
| M13 | Pointer inertia & disturbance | **PASS** | Sweep 10.287/255; reduced sweep 0; mobile tap 6.027 vs ambient control 5.557; ±4° cap and fine-pointer gate intact. |
| M14 | Labels & safe area | **PASS** | DOM labels always present, mirrored by `aria-current` on station links; no tooltip cards; phase/section/station leaf boxes 0 px² overlap; no overflow at 1440/820/390. |
| M15 | Evidence Trace signature | **PASS** | `evidence-interaction.webm`, 8.205/255; progressive reveal, Glacier only on selected path, DOM mirror + caveat. |
| M16 | Knowledge Engine signature | **PASS** | `knowledge-interaction.webm`, 10.383/255; strata, single 4° core step, Glacier dash, no-live-LLM caveat. |
| M17 | Thermal Field signature | **PASS** | `thermal-interaction.webm`, 7.564/255; committed spacings, illustrative label + `Data unavailable` + 45 °C marker. |
| M18 | Station transition | **PASS** | `station-transition.webm`; t0→final 13.096, t700→final 0 (settled <0.8 s); deep links settle directly. |
| M19 | Kinetic type & nav | **PASS** | Instrument Serif 28 px/400 unchanged; tracking −0.28→−0.42 px (=−0.01 em); docW/docH unchanged. |
| M20 | Performance + proof packet | **PASS** (software tier) | Proof packet complete; `npm run check` green; ticker pauses. Software tier detected (`ANGLE … SwiftShader Device`, DPR 1, backing 960=css 960). Six settled windows mean **35.1 / 33.3 / 42.3 / 36.8 / 32.3 / 36.8 ms** (aggregate **36.1 ms**, ≈27.7 fps), p95 max **66.8 ms** (≤100), max frame **116.8 ms** (≤250), no monotonic growth. One 42.3 ms window is a bounded transient. **Hardware tier: NOT MEASURED HERE** — not a PASS claim. |

## Findings and limitations

### C1 — Previous M06 `aria-current` note: CLOSED

The manager's fix is independently verified: `src/components/shell/PhaseReadout.tsx:63–70` sets/clears `aria-current="step"` on the six anchors in the same ≤10 Hz rAF path, and `src/app/page.tsx:72` server-renders `phase-threshold` as current to avoid hydration mismatch. Fresh browser probe found exactly one current anchor at each of eight sampled scroll positions in both full and reduced motion, reversible, with 0 console errors and unchanged scrollHeight. `home-scroll.webm` was re-captured after the fix. No finding remains.

### L1 — Hardware-GPU tier NOT MEASURED HERE

The container has no hardware GPU. The amended §9 dual budget is satisfied on the software-renderer tier (mean <40 ms, p95 ≤100 ms, max ≤250 ms, no monotonic growth). The ~60 fps desktop / p95 ≤33 ms full-tier criterion requires a real-hardware measurement and is **not** claimed as PASS. Record it as "not measurable here" per the amended verdict rule.

### Minor — closed / informational

- 820×1180 `← Previous`, `Index`, `Next →` now measure **44 px** each (`src/components/inspector/SpatialInspector.module.css:509–512`) — previous m4 closed.
- Reduced vs full whole-frame pixel delta is intentionally nonzero under FULL ambient motion; the amended M04 judges rects and DOM text, both identical.
- Clips remain 960×600 / 390×844 (QA harness size permitted by the brief); all ≤8.6 s.

## Re-verification summary

- **`npm run check`**: independently re-run, exit 0 — typecheck, ESLint, 3 test files / 12 tests, 13-route production build; server remained 200 afterwards.
- **Fresh-build spot checks**: M01 6/6 ≥2 on the exact amended crop; M04 rects and text identical; M07 E=0 at 327 ms with 0 prevented scroll events; M20 software tier PASS with bounded jank; 820 px targets 44 px; M06 exactly one `aria-current="step"` anchor at 8/8 positions in both full and reduced motion with 0 console errors.
- **No regressions**: reduced motion byte-identical at rest, pointer/touch gating, all three station signatures, facts (94.6/92.8/37-item + caveat; 763/774 + no-live-LLM; Data unavailable/illustrative/45 °C), privacy (no roll/phone/student email), direct links, console (0 errors) — all intact.

## Proof packet confirmation

Complete and consistent with the amended rules:

- `docs/screenshots/motion/home-opening.webm`, `home-pointer.webm`, **`home-scroll.webm` re-captured after the `aria-current` fix (6.9 s)**, `station-transition.webm`, `evidence-interaction.webm`, `knowledge-interaction.webm`, `thermal-interaction.webm`, `inspector-transition.webm`, `mobile-home.webm`, `mobile-station.webm`
- `docs/screenshots/motion/pairs/*.png` — 65 PNGs (12 original settled FULL idle pairs, reduced/interaction/parity pairs, plus 16 fresh `final-m01-*` / `final-m04-*` spot-checks)
- `docs/screenshots/motion/manifest.md` — routes, motion settings, timestamps, method, exact amended crop, dual M20 budgets, and the NOT-MEASURED-HERE hardware label.

**Report path:** `/home/bruhpika_ex/Projects/Portfolio/the-field-portfolio/docs/QA_REPORT.md`
