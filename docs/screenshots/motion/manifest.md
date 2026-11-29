# THE FIELD — motion proof manifest (FINAL independent QA pass, 2026-11-29)

**Reviewer:** QA & Performance subagent (read-only on implementation).
**Target:** FINAL fresh production build at `http://localhost:3000` (`next start`, Next.js 16.4.6), after the manager's M01/M06/M07/M20 fixes, the dual frame-budget amendment, the precise M01 crop / M04 parity rules and the 820 px touch-target fix. Rules followed: `docs/MOTION_DIRECTION.md` §9 as amended.
**Method:** local Playwright CLI with real Chromium + SwiftShader WebGL; Playwright `recordVideo` WebM/VP8;
FFmpeg raw RGB24 decode and mean absolute per-channel delta on a 0–255 scale (`/tmp/opencode/frame-diff.js`);
in-page instrumentation for `preventDefault`, CSS custom properties, rAF intervals and GL draw calls.
**Resolution:** 960×600 desktop, 390×844 mobile; clips ≤9 s. **Motion:** `AUTO`→full unless a row says reduced.
**Build check:** `npm run check` independently re-run — typecheck, ESLint, **3 files / 12 tests**, production build (13 routes), exit 0.

> Static screenshots are never used as proof for a motion row. All numbers below were measured on the production server after the fixes; the previous (pre-fix) proof directory was replaced.

## 1. Playwright video clips

| File | Route / URL | Motion | Length | Demonstrated window (approx.) | Result |
|---|---|---|---|---|---|
| `home-opening.webm` | `/` | full | 8.6 s | 0.2–4.4 s arrival (assembly → camera → 3 beats → sweeps); reload ≈4.5 s; SKIP click ≈5.2 s → handoff | PASS |
| `home-pointer.webm` | `/` | full (skip at 0.9 s) | 5.2 s | ≈1.4–4.4 s slow multi-direction mouse sweep; field/apparatus visibly shift | PASS — pair 10.287/255 |
| `home-scroll.webm` | `/` | full (skip at 0.9 s) | 6.9 s | re-captured after the `aria-current` fix; six ≥250 ms native wheel steps; rail cycles `PHASE 00/THRESHOLD` → `05/SIGNAL`, camera + kinetic type respond, then reverses | PASS — pair 19.121/255; all six labels visible; exactly one current anchor per band |
| `station-transition.webm` | `/research` → `/research/battery-thermal` | full | 6.6 s | pointer hover of knowledge preview; keyboard focus of text-list link; Enter → inspector | PASS |
| `evidence-interaction.webm` | `/research/parallm-pybamm` | full | 6.1 s | stage 03 → 05 → 02; progressive path reveal, sheet advance, DOM detail mirror | PASS — 8.205/255 |
| `knowledge-interaction.webm` | `/research/cheme-llm` | full | 5.7 s | strata 03 → 04 → 02; Glacier path, one 4° core step, DOM detail mirror | PASS — 10.383/255 |
| `thermal-interaction.webm` | `/research/battery-thermal` | full | 5.2 s | material + documented metric changes; contour re-spacing, DOM chart/table, illustrative label retained | PASS — 7.564/255 |
| `inspector-transition.webm` | `/research/parallm-pybamm` | full | 8.6 s | tabs Evidence → Results, Expand → Collapse, Next → project | PASS |
| `mobile-home.webm` | `/` (390×844, touch) | full | 6.7 s | arrival, touch tap, native scroll, second tap | PASS — no pointer parallax |
| `mobile-station.webm` | `/research/parallm-pybamm` (390×844, touch) | full | 5.2 s | tap stage 03, tap Method tab, native scroll | PASS |

## 2. Frame-difference pairs (`pairs/`)

65 PNGs total; all pairs are 500 ms apart unless the row says otherwise. `meanDelta` is the mean absolute per-channel delta;
`pass2of255` means ≥2/255. Pairs prefixed `final-` were captured on the final fresh build against the amended crop/parity rules (§4).

### M01 — settled FULL idle, object region 420×420 at x330 y70, 500 ms apart

Captured at ≈4.5 s after navigation, twelve consecutive windows, own crop and FFmpeg method (not the 3D agent's dev-server crop):

| Pair | Mean Δ | Pair | Mean Δ |
|---|---|---|---|
| `full-idle-0-a/b` | **2.455** | `full-idle-6-a/b` | **3.794** |
| `full-idle-1-a/b` | **4.105** | `full-idle-7-a/b` | **2.947** |
| `full-idle-2-a/b` | **3.602** | `full-idle-8-a/b` | **3.515** |
| `full-idle-3-a/b` | **2.941** | `full-idle-9-a/b` | **3.214** |
| `full-idle-4-a/b` | **3.598** | `full-idle-10-a/b` | **3.267** |
| `full-idle-5-a/b` | **3.293** | `full-idle-11-a/b` | **2.951** |

Range **2.455–4.105**, 12/12 ≥2 → **PASS**. No frame pair is byte-identical.
`full-viewport-a/b` (whole 960×600) = **0.965** — expected, because the dark negative space dilutes the object crop; the criterion is specified for the object region.

### M04 — reduced idle and parity

| Pair | Region | Mean Δ | Criterion | Result |
|---|---|---|---|---|
| `reduced-idle-a.png` → `reduced-idle-b.png` | 420×420 object | **0**, SHA-256 `8c463a82663a458c` on both | byte-identical | PASS |
| `reduced-pointer-a.png` → `reduced-pointer-b.png` | 420×420 object | **0** after a 500 px mouse sweep | no parallax | PASS |
| `full-final.png` → `reduced-final.png` | 960×600 | **1.991** | ≤0.5 whole frame | note below |
| same frames, 280×320 DOM text band | text only | **0** | identical typography | PASS |

The 1.991 whole-frame value is dominated by the required FULL ambient loop (stronger after the M01 fix); composition, sizes, tracking and HUD text are identical. The ≤0.5 whole-frame wording in M04 remains in tension with M01 — judged on composition parity.

### Interaction pairs

| Pair (A → B) | Region | Mean Δ | Timing | Result |
|---|---|---|---|---|
| `pointer-a` → `pointer-b` | 460×410 object | **10.287** | 300→860 px sweep, 250 ms settle | PASS |
| `scroll-a` → `scroll-b` | 960×600 | **19.121** | six native wheel steps | PASS |
| `evidence-a` → `evidence-b` | 960×500 | **8.205** | 260 ms after stage click | PASS |
| `knowledge-a` → `knowledge-b` | 960×500 | **10.383** | 260 ms after stratum click | PASS |
| `thermal-a` → `thermal-b` | 960×500 | **7.564** | 260 ms after metric click | PASS |
| `transition-t0` → `transition-final` | 460×410 | **13.096** | URL change vs +1.6 s | PASS (travel, not cut) |
| `transition-t700` → `transition-final` | 460×410 | **0** | +700 ms vs +1.6 s | PASS (settled ≤0.8 s) |
| `mobile-ctrl-a` → `mobile-ctrl-b` | 310×430 object | **5.557** | 300 ms ambient baseline (touch) | reference |
| `mobile-tapped` → `mobile-ctrl-b` | same | **6.027** | 300 ms after touchscreen tap | PASS — ≈baseline, no pointer response |

## 3. Other production measurements

| Check | URL | Motion | Measurement | Result |
|---|---|---|---|---|
| Natural arrival handoff | `/` | full | SKIP removed after **4082 ms from navigation start** (≈3.7 s timeline) | PASS |
| Skip click / Enter / Escape | `/` | full | **377 / 283 / 196 ms** | PASS |
| Prevented wheel/touch events | `/` | full | `Event.prototype.preventDefault` wrapper: **0** | PASS |
| Document height under scroll | `/` | full | **1125 → 1125 px** | PASS |
| Scroll energy (header `--nav-dot-scale` 10 Hz mirror) | `/` | full | E≈0.027 at wheel stop → **0.013 at 88 ms, 0.007 at 288 ms, 0 at 388 ms**, stays 0 through 2 s | **PASS** (<0.02 well before 800 ms) |
| Phase traversal (rail `[data-phase]`) | `/` | full | p=0→0, 0.12→1, 0.30→2, 0.55→3, 0.75→4, 0.96→5; labels `PHASE 00/THRESHOLD` … `PHASE 05/SIGNAL` | PASS — all six bands |
| Phase anchors | `/` | full | six `<h2 id="phase-threshold|observation|calibration|stations|profile|signal">` with real heading text | PASS |
| Reduced phase mirror | `/` | reduced | p=0→0, 0.30→2, 0.75→4, 0.96→5 (synchronous, no ticker) | PASS |
| HUD geometry | `/` at 1440/820/390 | full | phase/section/station/motion leaf boxes pairwise overlap **0 px²**; nav–INDEX gap **16 px** at 1440/820; `scrollWidth == innerWidth` | PASS |
| Governance | `/` | full/reduced | REDUCED → `data-motion=reduced`, `aria-pressed=[f,f,t]`, persists through reload; AUTO + OS reduce → reduced, OS back → full | PASS |
| WebGL off | 5 3D routes | full | 0 canvases, 1 fallback, complete H1/main text, 0 page errors | PASS |
| Direct links | 6 routes | full | no `CALIBRATING`, H1 present | PASS |
| Typography under scroll | `/` | full | Instrument Serif 28 px / 400 unchanged; tracking −0.28→−0.42 px (=−0.01 em); `docW`/`docH` unchanged | PASS |
| Integrity | inspector routes | full | 94.6%/92.8%/37-item/`No experimental validation is claimed`; 763/774/`does not connect to a live LLM`; `Data unavailable`/illustrative/45 °C | PASS |
| Console | every clip + audits | both | 0 pageerrors, 0 console errors | PASS |
| Software renderer tier | `/` | full | unmasked renderer `ANGLE … SwiftShader Device (Subzero)` → software tier active | confirmed |
| GL draw calls visible / off-screen | `/` | full | **910.9/s → 0/s** when canvas moved off-screen | PASS (pause) |
| rAF frame intervals (container, software tier) | `/` | full | first pass mean 36.2 ms; settled six-window aggregate **36.1 ms**, p95 **≤66.8 ms**, max **≤116.8 ms**, no monotonic growth | **PASS vs software-tier budget**; hardware tier NOT MEASURED HERE |
| `npm run check` | repo | — | exit 0; 3 files / 12 tests; 13-route build | PASS |

## 4. FINAL verification on the amended contract (fresh build)

| Check | Rule applied | Production evidence | Result |
|---|---|---|---|
| M01 crop | exactly 420×420 at x=330, y=70 in 960×600 | Six fresh 500 ms pairs `final-m01-0…5-a/b`: **2.996 / 3.884 / 3.315 / 3.589 / 2.594 / 3.646** — 6/6 ≥2; no identical pair | PASS |
| M04 parity | element rects / final framing + DOM-text delta 0; whole-frame pixel delta informational | Full vs reduced: header 0,0,960,56; rail 0,548,960,52; `#field-title` 31,264,214,59; phase 31,575,123,14; type Instrument Serif 28 px/400/−0.28 px — **all identical**; `body.innerText` identical (1010 chars, delta 0). Reduced idle object frames byte-identical (SHA-256 `8c463a82663a458c`) | PASS |
| M06 phases | six labels + anchors + `aria-current` mirror | Fresh independent probe (full and reduced, 8 scroll positions incl. reverse): labels `PHASE 00…05`, six `<h2 id="phase-*">` in reading order, **exactly one `aria-current="step"` anchor at every band** (`phase-threshold` → `phase-signal` and back), `scrollHeight` 1125 throughout, **0 console errors** over the runs | PASS (fix verified) |
| M07 energy | E<0.02 before 0.8 s snap; no hijack | E≈0.027 at stop → **0.013 @26 ms → 0 @327 ms**, stays 0 to 1.1 s; `preventDefault` **0**; height **1125→1125** | PASS |
| M20 software tier | mean <40 ms, p95 ≤100 ms, max ≤250 ms, no monotonic growth | DPR 1, backing 960=css 960, unmasked renderer `ANGLE … SwiftShader Device`; 6 settled windows mean **35.1 / 33.3 / 42.3 / 36.8 / 32.3 / 36.8 ms** (aggregate **36.1 ms**, ~27.7 fps), p95 max **66.8 ms**, max frame **116.8 ms**, sequence fluctuates (no monotonic growth); one window 42.3 ms is a bounded transient | PASS |
| M20 hardware tier | ~60 fps / p95 ≤33 ms **on real hardware** | No hardware GPU in this container | **NOT MEASURED HERE** |
| 820 px touch targets | prev/index/next ≥44 px at ≤900 px | `← Previous` 44 px, `Index` 44 px, `Next →` 44 px at 820×1180 | PASS |
| Build | `npm run check` | exit 0, 3 files / 12 tests, 13 routes | PASS |

## 5. Limitations

- **Hardware-GPU tier: NOT MEASURED HERE.** The container has only SwiftShader. The software-tier budget passes; no 60 fps hardware claim is made or implied.
- **M06 `aria-current` corrective note — CLOSED.** `src/components/shell/PhaseReadout.tsx:63–70` sets/clears `aria-current="step"` on the six anchors inside the same ≤10 Hz rAF path; `src/app/page.tsx:72` server-renders `phase-threshold` as current. Independent re-probe: exactly one current anchor at all eight sampled positions in both `no-preference` and `reduce`, 0 console errors, scrollHeight 1125 unchanged; `home-scroll.webm` re-captured.
- Whole-frame full-vs-reduced pixel delta is intentionally nonzero during FULL ambient motion; per the amended M04 it is informational, not a parity failure.
