# THE FIELD — motion & interaction direction (authoritative contract)

Owner: Creative Direction. Status: **authoritative for motion and interaction only**.
All implementation agents read `docs/CONTRACTS.md`, `docs/ART_DIRECTION.md` and this
file before editing. This document does **not** reopen the visual contract: typography,
palette, dark identity, project facts, routing and architecture are **APPROVED** and
must be preserved exactly as specified in `docs/ART_DIRECTION.md` §0 and §7.

**Intent of correction.** The current build is a beautiful but *inert* museum object:
it holds a still frame, it does not perform. The correction is to make THE FIELD an
immersive, motion-driven, interactive WebGL instrument with cinematic pacing in the
spirit of Active Theory — original, never a copy of their work. We add **time, space
and response**; we do not add decoration. The six-colour palette, the three self-hosted
fonts, the restrained composition and the fixed HUD bands are non-negotiable. Every
new move must be guided, purposeful, damped, reversible and backed by DOM text.

---

## 0. Locked constraints (no renegotiation)

- **Palette, exact:** Void `#0A1013`, Graphite `#182125`, Frost `#E6ECEB`, Alloy
  `#A9B9BC`, Glacier `#91BEB4` (active/selected only), Interference `#89849F`
  (documented warning only). No new hue, neon, bloom, post-processing, generic CSS
  gradient, glassmorphism, giant glowing cursor or random particle cloud. Glacier
  occupies **one focal role per frame**.
- **Typography:** Instrument Serif (editorial), Inter Tight (interface), IBM Plex Mono
  (instrument). Sizes, tracking and case in `docs/ART_DIRECTION.md` §7 are frozen.
  Motion may change transform, opacity, clip and tracking **within ±0.01 em**. It must
  never change family, size, weight or line breaks, and must never introduce a layout shift.
- **Facts:** all critical facts, caveats, numbers and `Data unavailable` states remain
  real DOM text. Canvas motion never asserts a result. No invented temperature fields,
  no fake retrieval paths, no live-LLM implication.
- **Input:** native scroll only. No `preventDefault` on wheel/touch, no snap points, no
  scroll hijacking, no focus stealing, no forced camera takeover of keyboard navigation.
- **Ownership:** GSAP owns scene/camera timelines; anime.js owns interface
  micro-interactions; the two never animate the same property (see §8).

---

## 1. Diagnosis — why the current result reads as static and generic

Evidence: `docs/screenshots/final/{desktop-home,desktop-research,desktop-parallm,
desktop-cheme,desktop-thermal,mobile-home}.png` and current source.

1. **No continuous loop.** `CanvasScene.tsx` uses `frameloop="demand"` and the old
   `DemandTicker` was removed. Frames are requested only by GSAP `onUpdate`, pointer
   input, state changes and the damping tail in `CameraRig`. Once those settle the
   canvas is a still image. Every final screenshot is therefore a *catalogue plate*:
   correct, composed, and lifeless. A visitor who does not move the pointer sees zero
   motion on load after the 1.6 s intro.
2. **Pointer parallax is the only live response.** `CameraRig` bounds fine-pointer bias
   to ≈±0.11 world units / ±2° (the old build; §5 raises this to ±4°) and damps it, then
   goes quiet. There is no inertia beyond smoothing, no proximity response, no field
   disturbance, no object reaction.
3. **Static DOM diagrams.** The station visuals (`EvidenceNetwork`, `KnowledgeEngine`,
   `ThermalEnvironment`, `ThermalChart`) and the scene-side stage controls change state
   instantly on click. In `desktop-parallm.png` / `desktop-cheme.png` / `desktop-thermal.png`
   the paths, strata and contours are printed linework, not transitions. Selection is a
   redraw, not a reveal.
4. **No arrival choreography.** `CalibrationSequence.tsx` is a 900 ms scan-line in the
   lower rail, not an arrival. The only scene beat is the camera z 8.4→7.2 intro. The
   apparatus is simply *present*; the viewer never sees it assemble or calibrate.
5. **No kinetic typography.** All DOM text is fixed opacity/position. The gallery name,
   mono scale and station titles never breathe with scroll or velocity. `desktop-home.png`
   has a lovely static label and a static object with no temporal relationship between them.
6. **No spatial station transition.** Research `StationApparatus` switches group
   visibility and `CameraRig` tweens to a preset; there is no environment crossfade, no
   title reveal tied to camera travel, no sense of *travelling to a station*. The research
   screenshot shows three tiny distant previews with no invitation to move through space.
7. **Scroll is mapped, not narrated.** `ScrollProbe` writes `scrollProgress` 0–1 and
   `FIELD_WAYPOINTS` mixes three camera states. That is a continuous camera track, but it
   is not a six-phase story: typography, HUD and environment do not participate, and there
   is no velocity energy — fast and slow scroll look identical.
8. **Motion governance is ambiguous.** `useReducedMotion()` (OS `prefers-reduced-motion`)
   feeds `FieldProvider`; `MotionToggle` is a binary FULL/REDUCED switch that overrides
   the OS. There is no explicit `AUTO`, and an override can silently leave a user in a
   state they did not choose. The new contract keeps OS respect but adds a legible manual
   `AUTO / FULL / REDUCED` setting and **never silently disables motion for everyone**.

Comparison with `docs/screenshots/baseline/`: the baseline was loud, generic and
over-filled (giant grotesk name, concentric wallpaper rings, card grid, opaque panel,
dev badge). The final build correctly subtracted all of that. **Do not add it back.**
The missing dimension is choreography, not content density.

---

## 2. Six-phase scroll narrative — observation → signal

The five named phases are preserved in order; a sixth **THRESHOLD / arrival** phase is
added at the head so the story has an entry. These are *camera/HUD/environment states
over the real DOM document*, not scroll-jacked panels. **Required from the Interface
agent:** all six phases are backed by **real DOM phase anchors** (sections/headings with
stable ids) and the lower rail carries a **phase readout** — e.g. `PHASE 02 /
CALIBRATION` — as DOM text mirrored by `aria-current` on the active anchor. The anchors
and readout are the accessible equivalent of the camera story; they are never gated on
the canvas or on motion, and never rely on an invisible scroll trap. Native `scrollHeight`
must not change because of motion.

| Phase | Scroll p | Camera | Environment | Typography | HUD |
|---|---|---|---|---|---|
| **00 THRESHOLD** | 0.00–0.06 | Hold final intro framing (0.35, 0.25, 7.2 → target 0.18,0,0, fov 38); no drift | Void calm, E≤0.05, contours invisible | Kicker `FIELD / 00 — OBSERVATION` settles last from arrival; name at final tracking −0.01em | Rail shows `SECTION 01/04 · FIELD`, station `UNASSIGNED` |
| **01 OBSERVATION** | 0.06–0.22 | Slow orbit-in-place: yaw +1.5°, pz 7.2→6.4, target to core collar | First depth layer separates; one light filament appears; sample points begin guided passes | Name tracking −0.01em→−0.005em, CTA hairline draws 40 px→full over 500 ms | Scale ticks brighten 0.45→0.65; kicker unchanged |
| **02 CALIBRATION** | 0.22–0.42 | Push to probe: (0.62, 0.12, 4.55), target (0.55,−0.06,0.32), fov 38→32 (`FIELD_WAYPOINTS[1]`) | Planes P1/P2 separate by +0.18 z / −0.14 y; two probe beats; etched ticks index 5° once | Mono annotation `CALIBRATION / 02` word-stagger 18 ms; description clips in per line | Rail station field switches to `PROBE / ACTIVE`; one Glacier needle tick |
| **03 RESEARCH STATIONS** | 0.42–0.68 | Pull back and arc across the three station presets without jumping: pz 4.55→8.2→11.5, target sweeps left→centre→right | Field filament count up to 5, depth layers parallax at 0.4/0.7/1.0; environment crossfade tint stays Void | Masthead `Three apparatuses. One measurement field.` word-stagger 60 ms; station list rows reveal 90 ms apart | Rail shows `STATION 01–03` markers; active marker Glacier only |
| **04 PROFILE** | 0.68–0.86 | Wide, slightly elevated retreat: (−0.2, 0.38, 8.25), fov 40 (`FIELD_WAYPOINTS[2]`), assembly scale 0.88→0.81 | Energy decays; filaments reduce to 1–2; contours fade to ≤0.02 alpha; ambient loop continues | Masthead scale 1→0.985; tracking returns −0.015em; no letter animations | Rail `SECTION 03/04 · PROFILE`; velocity needle returns to rest |
| **05 SIGNAL** | 0.86–1.00 | Quiet hold at `sceneConfig.camera.quiet` (0,0,12), zero roll, no auto-orbit | Void stable, E≤0.02; ambient loop continues at low amplitude (legible at 500 ms); one Glacier dot maximum | CTA `Explore Research` re-emphasised once (hairline redraw), then holds | Rail `SECTION 04/04 · SIGNAL`; INDEX control remains reachable |

**Scroll velocity energy.** A single passive listener measures `dy/dt` from native
scroll, normalises it to `E ∈ [0,1]`, and writes it to a ref (not React state). Both
filters are fast and delta-time based: attack `τ≈0.12 s`, **release `τ=0.12–0.15 s`
(shipped value 0.14 s in `src/lib/motion-bus.ts`)**. With that release, `E` falls below
0.02 in well under 0.8 s; separately, after **0.8 s with no scroll input the bus applies
a hard snap to `E = 0`** so the resting state is deterministic. The snap is a zeroing
safety, not the release itself — there is no slow 0.6 s decay tail and no residual
value lingering at rest. `E` modulates, within hard caps: flow-field amplitude ≤0.06
alpha, filament count 0→5, filament dash speed 0.3→1.2 units/s, contour breathing ≤3%
spacing, truss micro-vibration ≤0.25°, nav tracking +0.02 em, HUD needle deflection
≤4 px. `E` never modifies scroll position, document height, `overflow`, layout or hit
targets; it decays monotonically after scroll stops and reversing scroll reverses every
E-driven response. Phase changes use a ±0.02 deadband and a ≥180 ms retarget lockout so
a threshold cannot oscillate the camera; `tween overwrite: "auto"`, no spring overshoot.

**FULL-motion continuity.** The ambient loop (§4) runs through all six phases while the
canvas is visible; `E` modulates its intensity but never freezes it. Only REDUCED motion
(and the WebGL fallback) renders a still frame.

**Direct-link and keyboard safety.** Every phase is optional visual context. Deep links
(`/`, `/research`, `/research/[slug]`, `/profile`, `/contact`) boot directly to their
final composition with no arrival gate. Home/End/PageUp/PageDown and Tab are never
intercepted. Phase state never gates focus, reading order or `aria-current`. A keyboard
user who never scrolls can still open INDEX and reach every station via the real text
list. If the canvas is absent, phases are simply not rendered; the document is complete.

---

## 3. Arrival / opening sequence (≤4.0 s, skippable, non-blocking)

Timeline is owned by one GSAP timeline plus the camera tween; there is no full-screen
loader and no DOM content is gated on WebGL readiness. Hard cap **4.0 s**, measured by
`gsap.ticker` time, not frame count.

| t (s) | Beat | Composition / implementation anchor |
|---|---|---|
| 0.00–0.25 | Void hold | Background is already painted (server `SceneFallback`, `aria-hidden`). Header/rail in reserved bands. No spinner, no overlay. DOM text is in the document from first paint. |
| 0.20–1.10 | Apparatus assembly | `ApertureAssembly`: truss `SegmentMesh` members extend from core outward (stagger 70 ms), then `GIMBAL[0..2]` groups seat with rotation offset A +3° / B −5° / C +2° and scale 0.985→1 (stagger 90 ms), then core resolves, then probe shaft extends 0.08→final, then six iris blades rotate 8°→0°, then `ContourField` fades in last. |
| 0.60–1.60 | Typography stagger | Kicker (mono, 18 ms per letter) → name line 1 → line 2 (word clip+translateY 0.28em→0, 55 ms apart, 420 ms each) → discipline → description lines → CTA hairline → scale ticks. Name tracking 0.04em→−0.01em over 900 ms. No blur, no scale >1.03. |
| 1.00–2.80 | Camera establishing | z 8.4→7.2, target (−0.10, 0.10, 0)→(0.18, 0, 0), fov 38, 1600 ms `power2.inOut`, one shot. Matches `ART_DIRECTION.md` §8. |
| 1.60 / 2.20 / 2.80 | Calibration beats | Probe tap: tip scale 1→1.06→1 in 140 ms, 90 ms gap; etched ticks advance one 5° index per beat; one Alloy→Glacier pulse travels along the tick path (900 ms); Glacier rim 0→0.55→0.25. Beats are discrete and separated by silence. |
| 2.60–3.40 | Field boot | One optical sweep across the lens disc (`uSweep` 0→1, 400 ms); depth layers separate to rest; ≤5 measurement points make one guided pass along precomputed arcs, then hold. |
| 3.40–4.00 | Handoff | All arrival properties at final values; `setCalibrationDone(true)`; `setHovered`/`setSelected` handlers armed; scroll/pointer refs live; arrival timeline killed, phase offsets handed to `useFrame`, and the FULL-motion ambient loop (§4) starts. Focus is **not moved**. Interactive state is a living, continuously rendered scene, never a frozen plate. |

**Skip.** A `SKIP` control is present in the rail slot from t=0 (`CalibrationSequence`
already uses a portalled `role="status"` slot). Click, Enter, Escape or any camera-
irrelevant key calls `timeline.progress(1)` + `setCalibrationDone(true)`; no modal, no
focus trap, no scroll lock. A user may skip before the canvas has loaded; DOM text is
already complete. Never show an "apartment-loading" percentage or blocking overlay.

**Reduced-motion arrival.** The timeline is **not created**. All end states (final
camera framing, final assembly rotations, resolved text at final tracking, rim at
rest, `calibrationDone=true`) are written synchronously at t=0, with ≤120 ms
(`sceneConfig.reducedMotionDuration`) used only for a possible CSS opacity settle.
The still screenshot must match the full-motion final frame: same object scale, same
label position, same HUD. No scan line, no stagger, no parallax, no beats and **no ambient
loop** — reduced motion is a genuinely still frame, not a slow one.

---

## 4. Aperture Assembly motion grammar

Rule: **not everything spins**. Large geometry oscillates within fixed caps on long,
different periods with dwell; small annotations make discrete indexed moves; nothing
rotates continuously or randomly. In FULL motion a continuous, art-directed **ambient
loop** is always running while the canvas is visible (§4.1) — deliberate, bounded and
visually legible, never a static hold. Every move is tied to a named scene component.

| Element (real component / source) | Motion | Period / amplitude | Owner |
|---|---|---|---|
| Gimbal A, r 2.30, tilt 9° X (`GIMBAL[0]`) | `rotation.z` sinusoid + scroll-energy multiplier ≤1.2× | 24 s, ±0.9° | delta-time `useFrame` on group ref |
| Gimbal B, r 1.88, tilt −14° Y (`GIMBAL[1]`) | `rotation.y` sinusoid, **opposite phase** | 37 s, ±0.55° | delta-time `useFrame` |
| Gimbal C, r 2.05, tilt 24° Z (`GIMBAL[2]`) | Indexed step: rotate 6° over 5 s, hold 8 s, repeat | 13 s cycle, one beat per cycle | GSAP timeline (ticker-driven frames in FULL; no beats in REDUCED) |
| Inner arcs 1.12 / 1.30 / 1.46 (`INNER`) | 5° tick index on the three calibration beats only, then rest | 3 beats, 90 ms apart, no loop | GSAP arrival timeline |
| Probe collar + shaft (`PROBE_TIP`, `SegmentMesh`) | Two calibration taps and a 1.5° collar rotation on arrival and probe focus | 140 ms per tap, ≥300 ms silence | GSAP |
| Planes P1 vertical / P2 horizontal (`frost` meshes + `createDatumGeometry`) | Separate z +0.25→+0.42 and y −0.55→−0.72 during CALIBRATION; alpha 0.12→0.18; reconnect on reverse | 700 ms, one plane leading the other by 140 ms | GSAP |
| Travelling light | Narrow Alloy→Glacier pulse along `createEtchedTicks` line path and a moving specular break across the lens disc; **no added light** (three-light budget) | One discrete pass per beat (900 ms), plus one slow ambient sweep per 6–8 s | GSAP uniform `uSweep` for beats; delta-time `useFrame` for ambient sweep |
| Measurement points (`createVolumeSamples`, ≤24) | Slow guided passes along precomputed arcs inside the tip ellipsoid; proximity eases nearest points ≤0.18 toward pointer within radius 1.5, returning ≤0.5 s | Continuous ambient pass, speed bounded; no random drift | delta-time `useFrame` |
| Contour volume (`ContourField`, ≤18 isolines) | Breathe ≤3% spacing continuously with E; fade in on arrival / CALIBRATION | E-driven, bounded | delta-time uniform |
| **AMBIENT-01 loop (FE-01 field + FE-02 filaments + FE-04 sweep + points + gimbal A/B/C)** | Continuous, art-directed phase advance: flow field scrolls, filaments travel their paths, one optical sweep crosses the disc, points make guided passes, gimbal A/B/C oscillate at their caps | **FULL: legible in a 500 ms frame difference — mean ≥2/255 in the object region**; REDUCED: no loop | one coordinated ticker + delta-time uniforms |

**Delta-time / ownership contract.** Continuous oscillation is computed as
`phase += Math.min(delta, 0.05) * omega` and written directly to object3D refs; GSAP
timelines own triggered beats and camera/scene transitions with `overwrite: "auto"`;
in FULL motion their `onUpdate` writes only properties/uniforms, because the §8 ticker is
the sole source of frame requests (REDUCED/fallback still use explicit `invalidate`).
GSAP and `useFrame` never write the same property in the same
phase. Where arrival animates a property later owned by `useFrame` (gimbal rotation),
GSAP **kills** its tween at completion and writes a phase offset into a ref; `useFrame`
then owns that property exclusively. No React `setState` occurs in `useFrame`.

**4.1 Ambient loop and frequency budget.** At most two active beats at once; ≥300 ms
silence between beats; large-geometry cycles ≥0.04 Hz; annotation cycles ≤1.2 Hz;
per-element amplitudes stay within the table caps (gimbal A ≤0.9°, B ≤0.55°, C's 6°
indexed step with an 8 s hold). In FULL motion the ambient loop is **visually apparent**:
consecutive frames 500 ms apart must differ by mean ≥2/255 in the object region, with the
flow field and light filaments contributing alongside the bounded geometry oscillation.
`E` may multiply ambient amplitudes by ≤1.4, never beyond the caps; there is no spin, no
random drift and no beat pile-up. REDUCED motion multiplies all amplitudes by 0 and
renders a still frame.

---

## 5. Living environment visual system

Shaders are used only where a parametric field is cheaper or impossible with the
existing three-light material set. Everything else stays geometry + shared materials.

- **FE-01 Interference / flow field (shader).** One full-frame plane behind the object,
  fragment shader summing 2–3 low-frequency sinusoids with a small domain warp driven by
  the shared pointer ref and E. Mix only Void→Graphite at ≤0.06 alpha; a Glacier trace
  at ≤0.10 alpha may appear **only** inside 0.8 units of the pointer and only when no
  other Glacier focal role is active. Mask the gallery-label region to zero. Purpose:
  spatial depth in negative space without new geometry or wallpaper contours.
- **FE-02 Light filaments (shader dash on thin geometry).** 3–5 hairline curves total,
  length ≤1.4 units, placed at z −2.4 / −1.2 / +0.6. Alloy at 0.20–0.35 alpha; at most
  one Glacier filament. A `uDash` uniform carries a narrow travelling highlight; count
  and speed are E-driven, capped. Filaments never multiply into a particle field.
- **FE-03 Depth layers.** Three transparent planes with parallax factors 0.4 / 0.7 /
  1.0 and alpha 0.05 / 0.08 / 0.12. No blur, no depth-of-field, no fog. Separation comes
  from scale and alpha only.
- **FE-04 Optical sweep (shader).** A narrow band (≤12% of disc width) on the lens
  material and the etched ticks, driven by `uSweep`. This is the only way to get a
  travelling specular with a fixed key light; no emissive, no flare, no bloom.
- **Pointer inertia and field disturbance.** One shared pointer ref in [−1,1] is damped
  with `k = 1 - exp(-6·dt)`; camera yaw/pitch parallax is bounded to **±4°** — still
  damped and reversible, but clearly visible on a slow mouse sweep — fine pointer only,
  disabled for touch and reduced motion. The pointer is projected to z=0; measurement
  points and filament endpoints within radius **1.5** displace up to **0.18 units** with
  smooth falloff and return within **0.5 s**. Moving the mouse must visibly bend the field
  and shift the apparatus. All values are clamped; no unbounded spring, no hit-target
  movement and no layout shift.
- **Hover identity labels.** DOM labels with hairline leaders at projected object
  positions; 13 px Inter Tight uppercase name plus 11 px mono index. Fade in 140 ms,
  no tooltip bubble, no card, pointer-inert. Keyboard focus on the mirrored text list
  produces the identical label. Labels never enter reserved HUD bands and are always
  visible on touch (no hover-only content).
- **Budget:** ≤3 depth layers, ≤5 filaments, ≤24 sample points, ≤18 isolines,
  ≤3 simultaneous beats. No random dots, no hue shift, no glow. The single Glacier
  focal role rule from §0 still governs every frame.

---

## 6. Three station worlds — distinct motion signatures

Each station moves differently; with labels removed, a clip of any station must be
identifiable. Geometry and material sets stay shared; motion language does not.

**6.1 Evidence Trace — ParaLLM-PyBaMM.** Five `SHEETS` document planes separate in z
by 0.12 increments and yaw ±1.5° over 600 ms, then reconnect on exit. The five
provenance `paths` reveal progressively: a per-path uniform `uReveal` travels 0→1 along
the polyline over 700 ms with 120 ms stagger (literature → extraction → parameter
representation → validation → integration). The selected stage disc advances one index
and its sheet comes forward 0.18; only that path is Glacier, all others stay Alloy ≤0.25
alpha. Ruled lines are abstract (no fake glyphs). Interference appears only for the
documented `No experimental validation is claimed` warning. DOM stage text updates in
lockstep with the reveal; nothing implies evidence that was not supplied.

**6.2 Knowledge Engine — ChemE-LLM.** Four `STRATA` assemble from collapsed y offsets
(±0.14) to their final positions bottom-up with 110 ms stagger; on selection the chosen
stratum rises +0.06 and the others settle −0.02. The camera pushes 0.35 units along the
view axis and fov 38→33 over 700 ms into the selected layer. The retrieval path uses the
existing cloned `activePathMaterial` opacity 0.12→0.92 (GSAP) plus a single travelling
dash to the faceted core; the core rotates 4° once per selection with a 1.5 s dwell,
never continuously. Strata differ only by Graphite→Alloy tonal steps. Hover/focus of a
DOM stratum mirrors the scene; the static presentation caveat remains in DOM text.

**6.3 Thermal Field — battery thermal modelling.** The pouch-cell cross-section and
its eight material plates stay fixed. On a documented metric/time change,
`createThermalContours(SPACINGS[metric], bands)` re-spaces contours and a `uPhase`
propagation travels outward from the cell centre over 900 ms, then settles. Contour
steps run Frost → Alloy → Graphite by documented value; Glacier marks only the selected
documented metric; Interference only on the documented 45 °C throttle marker. No
rainbow map and no emissive field. **Integrity rule:** the DOM label `Illustrative
geometry — no spatial temperature-field data was supplied` stays visible throughout the
animation; no numeric result is drawn in canvas; absent data renders `Data unavailable`.
The animation is a visual metaphor for the committed dataset, never a new result.

**6.4 Station selection choreography.** One camera travel to `stationPreset(id)`
(900 ms `power2.inOut`, direction follows prev/next) + environment crossfade 400 ms
(old station alpha→0, new→1, never two Glacier roles at once) + station title reveal
(Instrument Serif 32 px, words 60 ms apart, tracking →−0.015em) + inspector reveal
(reading-side blocks 90 ms apart, dock 140 ms). Total ≤1.4 s. A direct URL
`/research/[slug]` boots **already at the selected final state** — no arrival from the
overview and no forced scroll. Keyboard selection from the semantic list mirrors
`aria-current`; Escape/close returns to the overview with the same timing. Hover bias in
the overview remains ≤3.5% of frame and never replaces an explicit selection.

---

## 7. Kinetic typography and reactive navigation

- **Word/letter reveals.** Editorial text splits into `<span data-word>` units while the
  full string stays accessible on the parent; words translateY 0.28em→0 with clip and
  opacity 0→1, 55 ms stagger, 420 ms `power3.out`. Letter-level stagger (18 ms, 260 ms)
  is reserved for mono IDs, kicker and scale labels. No blur, no scale >1.03, no
  per-letter colour cycling. Tracking never exceeds the frozen scale range.
- **Scroll-tied tracking/scale.** Name tracking −0.005em→−0.015em across
  OBSERVATION→SIGNAL; masthead scale 1→0.985; mono tick opacity 0.45→0.8 with E.
  All reversible, all clamped, no reflow (reserve maximum tracking width).
- **Object labels.** DOM, positioned from projected world coordinates at ≤30 Hz from
  refs, damped, hidden behind camera or outside the safe area; hairline leader, Glacier
  only when active. Identical output for pointer hover and keyboard focus.
- **Navigation.** Active nav underline/dot transitions 220 ms `power2.out`. With E>0.5,
  nav tracking +0.02em and dot scale 1.15 max, decaying with E. INDEX overlay opens via
  `clip-path` inset 420 ms with focus trap and Escape restore; close is instant in
  reduced mode at the same final state. Focus ring remains 2 px Glacier and always visible.
- **Reduced parity.** All reveals apply their end states synchronously; no timer hides
  text, no velocity response, no stagger. Full and reduced screenshots must show the
  same words, sizes, tracking and positions.

---

## 8. Technical architecture recommendations

**One orchestration system per domain.** GSAP 3.15 is the primary scene/camera system
(camera proxy, assembly beats, station transitions, `uSweep`/`uReveal`/`uPhase` uniforms).
anime.js 4.5 owns interface micro-interactions (`CalibrationSequence` scan, nav dots,
label fades, tab underline). They never animate the same property; a property is assigned
to exactly one owner per phase and handed off explicitly (§4). No third animation library.

| Concern | Required approach |
|---|---|
| Frame updates | `useFrame((_, delta) => …)` with `dt = Math.min(delta, 0.05)`; write to object3D/uniform refs only. No `setState` per frame. |
| Shared signals | One manager-owned `MotionBus` of refs: `scrollProgress`, `scrollVelocity`, `pointer`, `energy`, `phase`, `time`. Single passive rAF writer; consumers read only. Energy attack `τ≈0.12 s`, release `τ=0.12–0.15 s`, hard snap to `E=0` after 0.8 s idle (shipped in `src/lib/motion-bus.ts`). DOM-visible state updates ≤10 Hz or on phase change. `ScrollProbe` stays passive. |
| Phase DOM | Interface agent adds six real DOM phase anchors with stable ids plus the lower-rail phase readout; the readout and anchor `aria-current` mirror the `phase` ref. No phase information exists only in the canvas or in a motion state. |
| `frameloop` | **FULL motion:** one coordinated ticker is the sole source of frame requests and calls `invalidate()` continuously — target cadence ~60 fps desktop / ~30 fps compact (actual rate governed by the dual budget below) — while the canvas is visible, so the ambient loop (§4.1) never stops. GSAP `onUpdate` writes uniforms/properties but no longer schedules its own frames. **REDUCED motion and WebGL fallback:** `frameloop="demand"` with explicit invalidation on state/pointer changes only; no ticker, still frame. Pause the ticker when `document.hidden` or the canvas is off-screen via `IntersectionObserver`; resume on visibility. DPR/quality tiers from `sceneConfig` remain unchanged. |
| Quality scaling | Respect `sceneConfig` dpr tiers, `contourLines` 18/12/8, `particles` 24/12/0. Mobile: no filaments, no pointer response, shader field at reduced alpha. Disable E-driven extras when `media === "mobile"`. No new geometry per frame; memoise and `useDispose`. **Dual frame budget:** **hardware GPU / full tier** targets ~60 fps desktop and ~30 fps compact with frame-time **p95 ≤33 ms**, measured on real hardware; **software-renderer fallback tier** (detected in `src/components/scene/quality.ts`) targets **≥25 fps mean** (<40 ms mean interval) with bounded jank only — p95 ≤100 ms, max ≤250 ms, no monotonic growth across repeated sampling windows. SwiftShader/container numbers are judged against the software tier only; hardware 60 fps **must be verified on real hardware** and cannot be claimed from a software-rendered container. |
| Governance | `MotionSetting = "auto" | "full" | "reduced"`. `auto` resolves from `useReducedMotion()` live (including OS changes); explicit `full`/`reduced` override it and are labelled as overrides in the control. OS reduce never silently disables motion for *everyone*; it is the default for the individual who requested it. |
| Docs sync | Manager updates `ART_DIRECTION.md` §8, `SCENE_ARCHITECTURE.md` performance and `QA_REPORT.md` cross-references after implementation. No implementation file is edited by Creative Direction. |

**Required visual proof clips** (recorded from the production build at 1440×900 and
390×844, 30 fps, H.264/VP9, ≤15 s each, stored in `docs/screenshots/motion/` with a
`manifest.md` listing route, motion setting, URL and timestamp):

1. `home-opening.mp4` — full arrival, 0→4 s, including skip demonstration.
2. `home-pointer.mp4` — pointer sweep showing inertia, parallax and field disturbance.
3. `home-scroll.mp4` — slow native scroll through all six phases with visible HUD/type response.
4. `station-transition.mp4` — index → each station via pointer and via keyboard list.
5. `evidence-interaction.mp4`, `knowledge-interaction.mp4`, `thermal-interaction.mp4` —
   one per station, showing the documented selection reveal and its DOM mirror.
6. `inspector-transition.mp4` — tab/expand/prev-next with dock and reading-side reveal.
7. `mobile-home.mp4` and `mobile-station.mp4` — touch behaviour, no pointer parallax.
8. Six still frame-difference pairs at p=0/0.25/0.5/0.75/1 and reduced vs full final frame,
   with mean per-channel delta recorded in the manifest.

**Proof method and directory.** `docs/screenshots/motion/` is the proof directory. Every
clip must be captured with **Playwright video** from the production build; all frame-
difference measurements must be computed with **FFmpeg** (frame extraction plus pixel
diff, or `signalstats`/`psnr`) and the numeric results written into `manifest.md` beside
the clip name, route, motion setting and timestamps. A screenshot alone never substitutes
for a clip or a measured frame difference.

---

## 9. QA acceptance checklist M01–M20

QA reports `PASS` / `FAIL` per row. **Screenshots alone are never sufficient for motion
rows.** M01, M02, M04, M06–M13, M15–M19 require video or frame-difference evidence with
timestamps; record the measurement method in the manifest. `npm run check` must pass.

| # | Criterion | PASS if… | FAIL if… |
|---|---|---|---|
| M01 | **Motion actually runs** | Playwright clip or ≥6 FFmpeg-measured frame pairs show mean absolute per-channel delta ≥2/255 in the **object region**, defined exactly as the **420×420 px crop at x=330, y=70 in the 960×600 QA capture** (x 330–749, y 70–489), between **500 ms frames at rest in FULL motion** (ambient loop, flow field and filaments contributing), and during arrival/scroll; whole-frame delta is informational only because dark negative space dilutes it; REDUCED frames are static by design | Frames byte-identical in that crop at rest in FULL, crop not measured as specified, or only screenshots supplied |
| M02 | Arrival ≤4 s, skippable | Timeline completes ≤4.0 s; SKIP/Enter/Escape reaches final state; no loader overlay | Timing exceeds 4 s, skip is ignored, or a blocking loader appears |
| M03 | DOM not gated on canvas | With WebGL stubbed off, all copy is present and interactive from first paint | Text or controls wait for canvas readiness |
| M04 | OS reduced-motion parity | `prefers-reduced-motion: reduce` settles at the same final composition: judged on **element rects / final framing** (object scale and centre, label and HUD positions, type sizes and tracking) plus a **DOM-text delta of 0**; no stagger, parallax or ambient loop. A nonzero full-vs-full whole-frame pixel delta during FULL ambient motion is expected and is **not** a parity failure | Different element rects or final framing, any DOM-text delta, animated hide, or byte-identical full frames demanded during FULL ambient motion |
| M05 | Manual AUTO/FULL/REDUCED | Three legible options; AUTO follows OS changes live; override is labelled; `aria-pressed` correct | Binary toggle only, silent global disable, or OS change ignored in AUTO |
| M06 | Six-phase narrative + DOM anchors | Video shows all six phases with distinct camera/HUD/type states and p bands per §2; six real DOM phase anchors with stable ids and the lower-rail phase readout exist, are in reading order, and mirror the active phase via `aria-current` | Fewer than six observable phases, phases not tied to scroll, or missing anchors / readout / `aria-current` mirror |
| M07 | Velocity energy, no hijack | Native scroll unaffected (`preventDefault` count 0, document height unchanged); measured release τ=0.12–0.15 s (≈0.14 s shipped); `E` <0.02 before the 0.8 s idle hard snap to `E=0`; no residual jitter at rest; response reverses | Scroll snapped/locked, release ≥0.6 s, energy persists past the 0.8 s snap, or response jitters at rest |
| M08 | Direct links & keyboard | All routes load directly at final state; Home/End/Tab work; phase state never gates focus or `aria-current` | Deep link animates from overview, keys intercepted, focus stolen |
| M09 | Ring grammar | A/B/C rotate on different axes/periods with handoff; no full spin; ≤1° idle | Rings rotate together, spin continuously, or GSAP and `useFrame` fight |
| M10 | Beats, planes, sweep, points | Two probe taps, 5° tick index, plane separation, one travelling pulse and one guided point pass are visible in video | Beats absent, planes static, sweep glows, or points drift randomly |
| M11 | Pauses / frequency budget | ≤2 simultaneous beats, ≥300 ms silence, no animation faster than budget | Constant motion, overlapping beats, or oscillation in a still frame |
| M12 | Environment budget & palette | ≤3 layers, ≤5 filaments, ≤24 points, ≤18 isolines; six colours only; one Glacier role | Extra hues, glow, gradients, random dots or budget overflow |
| M13 | Pointer inertia & disturbance | Visible, bounded ±4° yaw/pitch parallax with inertia; points/filaments displace ≤0.18 within radius 1.5 and return ≤0.5 s; clip proves the scene changes on mouse move; off on touch/reduced, no layout shift | Invisible sub-degree parallax, no field response, touch parallax, unbounded spring, or layout shift |
| M14 | Labels & safe area | Hover and keyboard focus produce identical DOM labels; no label in HUD bands; touch always shows them | Tooltip card, hover-only label, or overlap with rail/text |
| M15 | Evidence Trace signature | Progressive path reveal + document separation visible; Glacier only on selected path; DOM stages mirror | Instant redraw, identical paths highlighted, or unbacked evidence shown |
| M16 | Knowledge Engine signature | Strata assemble/reorder, camera push into chosen layer, path fade/dash to core, core rests between moves | Static strata, continuous spin, or live-inference implication |
| M17 | Thermal Field signature | Contour propagation uses only committed spacings; illustrative label visible throughout; `Data unavailable` where absent | Rainbow/emissive field, invented values, or label hidden during motion |
| M18 | Station transition | Camera + crossfade + title + inspector reveal ≤1.4 s; prev/next direction correct; deep link settles immediately | Cut instead of travel, double Glacier, or deep-link intro replay |
| M19 | Kinetic type & nav | Word/letter stagger, bounded tracking/scale, nav velocity response; families/sizes unchanged; focus ring visible | Fonts/sizes changed, layout shift, unstyled text hidden, or focus lost |
| M20 | Performance + proof packet | `npm run check` green; all Playwright clips and FFmpeg frame-diff manifest present in `docs/screenshots/motion/`; ticker pauses when hidden/off-screen. **Full tier (hardware GPU):** ~60 fps desktop / ~30 fps compact with frame-time p95 ≤33 ms — requires a real-hardware measurement recorded in `manifest.md`/`QA_REPORT.md`. **Software-renderer fallback tier** (`src/components/scene/quality.ts`): mean frame interval <40 ms (≥25 fps), p95 ≤100 ms, max ≤250 ms, no monotonic growth across windows; container results judged here only, with the hardware limitation explicitly documented rather than a claimed 60 fps pass | Build fails, proof packet incomplete, ticker stops at rest in FULL; full-tier p95 >33 ms on real hardware; software tier mean ≥40 ms or unbounded jank; or SwiftShader numbers presented as a hardware 60 fps pass |

**Final verdict rule.** any `FAIL` on M01, M04, M07, M15, M16, M17, M18 or M20 blocks
delivery. For M20, an unmeasurable hardware tier is **not** a FAIL when the software tier
passes and the limitation is documented; report it as "not measurable here", never as a
hardware 60 fps PASS. Other failures require a named corrective note and re-capture before
the manager signs off. When this contract conflicts with `docs/ART_DIRECTION.md` on
typography, palette or composition, **the art direction wins**; when it conflicts with
`docs/QA_REPORT.md` on whether motion exists, **this contract and the proof clips win**.
