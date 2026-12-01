# THE FIELD — scene architecture

Owner: 3D Environment Engineer. Describes `src/components/scene/**` and the
capability probe in `src/lib/webgl-detect.ts`, aligned with the authoritative
`docs/ART_DIRECTION.md` and `docs/MOTION_DIRECTION.md`.

## Entry point and robustness

`SceneMount({ className? })` is the only scene import used by other agents. It
stays a client component with no scene-specific props; existing exports are
unchanged (`SceneMount`, `SceneMountProps`, `SceneFallback`, `hasWebGL`).

```
SceneMount
  ├─ next/dynamic(() => import("./CanvasScene"), { ssr: false }, <SceneFallback/>)
  ├─ hasWebGL() probe (deferred to a requestAnimationFrame)
  ├─ SceneErrorBoundary
  └─ SceneFallback (static SVG, no dependencies)
```

- The fallback paints on the server and during canvas chunk loading. Every
  computed SVG coordinate is quantised to two decimals (`q()`), so server and
  client markup are byte-identical. There is no `Math.random`, clock or date
  input anywhere in the scene folder.
- `hasWebGL()` is cached, SSR-safe, probes `webgl2 → webgl → experimental-webgl`
  and releases its probe context with `WEBGL_lose_context`.
- Nothing essential is conveyed only by canvas; the static fallback is
  `aria-hidden` and carries no critical facts.

## Frame orchestration

`frameloop="demand"` is retained. A single `AmbientTicker` is the sole source
of continuous frame requests in FULL motion:

- an rAF loop calls `invalidate()` at `sceneConfig.ambientTicker.desktopFps`
  (60) or `compactFps` (30), paused by `document.hidden` and by an
  `IntersectionObserver` on the canvas;
- one `useFrame` callback calls `motionBus.advance(delta)` exactly once per
  rendered frame; no other component writes the bus;
- REDUCED motion mounts no ticker and renders no ambient frames. State changes
  invalidate explicitly and every final value is written synchronously.

`ArrivalProvider` owns one GSAP timeline that animates only a plain progress
object (`arrival.tsx`). Object3D properties and uniforms are written only by
`useFrame` from those values, so GSAP and `useFrame` never fight over a
property. On handoff the timeline is killed and the delta-time loop owns the
gimbals, sweep, points and contour breathing exclusively.

## Arrival

Home route only; deep links boot at final values. Truss extends from the core,
gimbals seat on three axes, core resolves, probe extends, six iris blades
rotate 8°→0°, contours fade last; camera z 8.4→7.2 with one `power2.inOut`
shot; calibration beats at 1.60 / 2.20 / 2.80 s (two probe taps, three 5° tick
indices, one travelling Alloy→Frost light while the Glacier tip dims). Total
duration 3.75 s ≤4 s. `calibrationDone` flipping true (SKIP/Enter/Escape, or
the DOM control) jumps the timeline to `progress(1)`. Reduced mode creates no
timeline.

## The Aperture Assembly (hero)

`ApertureAssembly.tsx` builds a layered, asymmetric machined object from
particular geometry, not repeated full circles:

| Element | Construction | Motion signature |
|---|---|---|
| Three gimbal bands | `createArcBandGeometry()` — chamfered rectangular cross-section swept 95–205°, 105–330°, 265–350°, each with centre offset, tilt and end caps | A `rotation.z` 24 s ±0.9°, B `rotation.y` 37 s ±0.55° opposite phase, C GSAP-owned 6° step / 5 s + 8 s dwell |
| Three segmented inner arcs | radii 1.12 / 1.30 / 1.46, 40–70° sweeps, merged ≤72 etched 5°/30° ticks with `aProgress` | ticks index on the three arrival beats; FE-04 sweep crosses the path |
| Alloy truss | seven unequal `SegmentMesh` members; dominant diagonal, tertiary braces, bolted joints | extends from the core on arrival via group scale |
| Core | matte ceramic drum (r 0.42, length 0.55) with recessed collar, occluding rear arcs | resolves on arrival |
| Probe | collar, shaft, conical tip, counterweight; one small Glacier tip | shaft extends; two 140 ms taps; tip dims during the Glacier beat |
| Optical layer | dark lens disc with six aperture blades, one controlled specular | blades rotate 8°→0°; FE-04 band crosses the disc |
| Measurement planes | two suspended frosted surfaces (1.6×2.4 vertical, 2.0×1.2 tilted horizontal), one datum rule and corner mark each | CALIBRATION separation +0.17 z / −0.10 y with 140 ms lag; bounded alpha breathing within 0.12–0.18 |
| Measurement volume | `ContourField` — 12–18 partial isolines in a ~1 unit ellipsoid at the tip, vertex-colour faded to Void, plus ≤24 deterministic sample points | ≤3% spacing breathing; guided point passes; pointer proximity ≤0.18 within radius 1.5, returning in ≈0.5 s |

## Shader-driven living environment

`shaders.ts` creates raw `ShaderMaterial` instances with sRGB vec3 uniforms
(no colour-space ambiguity, no new hue), disposed through `useDispose`:

- **FE-01** `LivingField` full-frame flow/interference plane: 3 low-frequency
  sinusoids, pointer+energy domain warp, a travelling envelope, Void→Graphite
  mix ≤0.06, a Glacier trace gated by `uGlacierAllowed` (off while the probe
  tip holds the sole Glacier role), and a zeroed lower-left label mask.
- **FE-02** ≤5 hairline filaments (3 on tablet, 0 on mobile) at z −2.4/−1.2/+0.6
  with an Alloy travelling dash and shader-side pointer bend ≤0.18 within
  radius 1.5; count/speed E-driven and capped.
- **FE-03** three alpha-separated depth layers (0.05/0.08/0.12) with parallax
  factors 0.4/0.7/1.0; no fog or blur.
- **FE-04** narrow optical sweep over the lens disc, etched ticks and the two
  frosted measurement surfaces. `uBeatSweep` is GSAP-owned; `uAmbientSweep`
  and a second, out-of-phase `uAmbientSweep2` are delta-time owned. Each plane
  also breathes within the approved 0.12–0.18 alpha range on a soft sawtooth,
  keeping the idle loop legible in any 500 ms window without a strobe.

## Three station environments

`StationApparatus.tsx` places genuinely different apparatuses in world space;
direct inspector routes frame a single station without remounting geometry.
All three listen to `field:station-stage`, `field:station-metric` and
`field:station-clear` advisory CustomEvents (DOM text remains authoritative).

| Station | Geometry | Motion signature |
|---|---|---|
| `parallm-pybamm` — Evidence Trace | five fanned source sheets, seeded abstract ruled lines, five routed provenance polylines, stage discs | sheets separate z +0.12 and yaw ±1.5° over 600 ms; per-path `uReveal` travels 0→1 over 700 ms with 120 ms stagger; selected path is the only Glacier; Interference only on the documented validation warning |
| `cheme-llm` — Knowledge Engine | four separated strata (Graphite→Alloy steps), faceted icosahedral core, branching retrieval paths | strata assemble from ±0.14 collapsed y with 110 ms stagger; selected rises +0.06, others settle −0.02; cloned path material 0.12→0.92 with one travelling dash; core steps 4° once per selection with a 1.5 s dwell |
| `battery-thermal` — Thermal Field | pouch-cell cross-section with eight plates and superelliptical isotherm bands | contours re-space from documented spacings only; `uPhase` propagates outward over 900 ms; Frost→Alloy→Graphite steps; Glacier only selected metric; Interference only throttle marker |

No numeric results or temperature values are drawn in the canvas; all facts,
caveats and `Data unavailable` states are DOM text owned by other agents.
Direct URL `/research/[slug]` settles immediately; reduced motion applies all
selection final states synchronously.

## Materials and lighting

`resources.ts` allocates one canvas-local set shared by all objects. Alloy is
metalness 0.62 / roughness 0.38 with a Frost-lifted Alloy colour; ceramic is
0.06 / 0.86; frosted sheets are unlit-diffuse at 0.12–0.17 alpha; the lens is
0.1 / 0.14. `color` values derive only from `tokens`. No transmission,
emissive, bloom, fog or post-processing.

Exactly three directional lights plus a low ambient: Frost key upper-left/front
(1.75), Graphite fill from the right (0.46), and a Glacier rim from behind
whose intensity GSAP raises to 0.55 only while a station or the aperture is
engaged.

## Camera choreography

`CameraRig.tsx` keeps one continuous, reversible scroll path (`FIELD_WAYPOINTS`)
and purposeful station presets. Scroll and mode changes are frame-rate
independent exponential damping; mode/station transitions are 900 ms GSAP
moves on a numeric camera proxy. Fine-pointer parallax reads the manager-owned
`motionBus.signals.pointerSmoothed`, is bounded to ±4° yaw/pitch, scales with
energy within the cap, and is disabled for touch and reduced motion. The
arriving camera offset is one of the GSAP-owned arrival values; after handoff
it is exactly zero. Advisory stage events add a ≤0.04-unit target bias.

## Quality tiers

`quality.ts` probes `WEBGL_debug_renderer_info` (with the generic `RENDERER`
string as a fallback) before the canvas is created. SwiftShader, llvmpipe,
softpipe, Mesa offscreen and WARP resolve to the **software** tier:

- DPR is capped at 1 and antialias is disabled;
- the full-frame FE-01 shader plane is not rendered (geometry and composition
  remain unchanged, so the apparatus and station worlds are intact);
- filaments drop to two (zero on mobile) while the three depth layers remain;
- the single ambient ticker is capped near 30 fps instead of the desktop 60.

Hardware GPUs keep the full tier with FE-01, up to five filaments and the
manager-owned DPR/contour budgets. The software tier is detected once at mount;
no renderer string is stored or sent anywhere.

## Performance

- DPR tiers come from `sceneConfig.dpr`; antialias disabled on mobile.
- Volume isolines use `sceneConfig.contourLines` (18/12/8) and sample points
  use `sceneConfig.particles` (24/12/0); mobile drops filaments and pointer
  response, tablet runs the 30 fps ticker and 3 filaments.
- Geometry and materials are created once in `useSceneResources()`; component
  buffers and shader materials are memoised and disposed through `useDispose`.
  Nothing is allocated per frame; no `setState` occurs in `useFrame`.
- Shaders use uniform updates only. No continuous geometry creation, no bloom,
  no extra lights.

## Contract compliance

- Critical facts stay in DOM text; the canvas is supplementary.
- No fabricated data or decorative numeric plots.
- Scene colours derive from `tokens`; interface CSS uses `var(--…)`.
- No sound, hover-only essential content, focus traps, bloom or glow.

## Known limitations

- WebGL probing is cached per page session; a lost context is handled only if
  React/Three throws, not by re-probing.
- The single console warning seen under Playwright,
  `THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.`,
  originates from `@react-three/fiber`'s internal store (`new THREE.Clock()`),
  not from this folder. No scene file constructs a `THREE.Clock`.
- Scene objects are supplementary pointer targets; accessible text lists and
  inspector controls remain the primary interaction path.
- Because the DOM arrival control owns `calibrationDone`, the visible length
  of the scene arrival follows that control; the scene timeline is ≤4 s and
  jumps to its final state on any skip.

---

# V3 additions (FX-01 … FX-10)

Owner: 3D / Motion Environment. The V2 sections above remain authoritative for
the frozen composition; everything below is additive and preserves that identity.

## Effect architecture

```
CanvasScene
  └─ EffectsGateProvider ── createEffectsGate(useField().effectBus)
       ├─ SwarmBridge (FX-10 final state only)
       └─ <Canvas frameloop="demand">
            └─ AmbientTicker  → motionBus.advance(dt) + effectBus.advance(dt)
                 (single writer of both buses, once per rendered frame)
            └─ CameraRig (FX-02, six waypoints WP0–WP5)
            └─ LivingField (FE-01 uLiquid/uWarp/uTunnel, FE-02/03)
            └─ ApertureAssembly (FX-01 lens target, FX-08 blade sweep)
                 └─ Momentum (FX-03, wrapper group only)
            └─ ContourField (FX-04 reuses the existing <=24 sample buffer)
            └─ StationApparatus (FX-06 SpecimenFlip wraps ThermalField)
            └─ TunnelTransition (FX-07, 12 partial arcs / 8 compact)
            └─ StationCarousel (FX-09, hidden until carousel is the hero)
```

`src/components/motion/effects-gate.ts` is a thin staging helper only: it listens
for advisory `field:v3-effect` CustomEvents (`{id, action, value?}`), calls
`effectBus.activate/trigger`, deactivates the previous hero before activating
the next, allows a visual handoff overlap of at most 200 ms and exposes
`snapshot()` for QA. It animates no property: GSAP owns scene/camera/uniform
scalars, anime.js owns interface micro-interactions, and the two never write
the same property. `src/components/motion/gate-context.tsx` provides one gate
per canvas.

`src/components/motion/animation-guard.ts` exports `animated(state)` =
`state.motion === "full" && !state.motionOff`. Every scene effect uses it.
`SceneMount` skips the WebGL probe entirely when `state.motionOff` and renders
the static, `aria-hidden` `SceneFallback`; no canvas, ticker or bus write exists
in OFF.

## Effect notes

- **FX-01** — `useLiquidLens` smooths `effectBus.signals.liquid` into FE-01's
  `uLiquid` (vec3: xy uv + strength). Touch tap-hold is mirrored from
  `field:v3-effect` events; the lens changes Void→Graphite alpha by ≤0.06 with
  no glow, hue or layout change. The mirrored DOM label stays interface-owned.
- **FX-02** — `FIELD_WAYPOINTS` now has six reversible scroll anchors
  (0 / 0.28 / 0.46 / 0.60 / 0.80 / 1). Energy from `motionBus` may scale travel
  by ≤1.4×, fov by ≤±1.5° and lateral drift by ≤0.12 units; it never touches
  scroll position, layout or hit targets. Deep links keep their direct preset.
- **FX-03** — `Momentum` wraps the Aperture in its own group. Drag impulse is
  clamped to ≤60°/s, decays with `k = 1 − exp(−3.2·dt)`, is limited to ≤35°
  travel, then returns to rest in ≤900 ms via one GSAP tween. Above 45°/s it
  dispatches the FX-04 disintegration trigger. DOM dock buttons are mirrored.
- **FX-04** — `ContourField` displaces the same `createVolumeSamples` buffer
  along deterministic out+back arcs (900 ms each) and dims contour alpha to
  0.12 at peak. A GSAP scalar is the only new owner; there is no new cloud.
- **FX-05** — `uWarp` is driven by a bounded 340 ms GSAP envelope, triggered by
  phase anchors 1/2/3 and station exit (read from `motionBus`) or an advisory
  `genie` event. DOM text is never warped.
- **FX-06** — `SpecimenFlip` provides a flip scalar via context; `ThermalField`
  applies 0→180° about the long axis (900 ms) then ≤0.06 plate increments
  (500 ms), reversible. Only documented material layers exist in canvas.
- **FX-07** — `TunnelTransition` uses 12 partial 292° arcs (8 on compact/software),
  one Glacier ring, an entry/exit iris and a fixed 900 ms duration. It only
  reacts to a `tunnel` trigger, which is reserved for >1 facet jumps.
- **FX-08** — `useIrisReveal` applies a 420 ms `power2.out` six-blade settle on
  phase change; `ApertureAssembly` adds a bounded 6° blade sweep.
  `irisClipPolygon(index, progress)` is exported for the interface DOM half;
  full text is in the DOM from first paint.
- **FX-09** — `StationCarousel` is mounted in station mode but visible only
  while `carousel` is the active hero. Drag, passive wheel and Arrow keys rotate
  a three-facet cylinder (radius ≈5); release snaps in ≤900 ms. Front facet has
  alpha 1, sides ≤0.4, back hidden. DOM keeps `aria-current`.
- **FX-10** — `SwarmBridge` mirrors progress into the bus and commits arrival at
  F completion. The proxy layer, SKIP control and first-visit persistence are
  interface-owned; the scene draws no agents.

## Motion Lab

`src/components/motion/lab/registry.ts` exports `labRegistry` with one
`LabPrototypeEntry` per `V3EffectId` and `LabPreviewProps {active, reduced}`.
Each engine is self-contained under `lab/`, wrapped by `LabStage` in its own
isolated R3F canvas with a private effect bus + gate (`useLabEngine`). Lab
controls dispatch `field:v3-effect`; start/replay resets the local clock. `active`
drives the invalidation ticker; `reduced` writes the synchronous end state and
starts no timeline. Unmount kills timelines/listeners and disposes geometry and
materials, so selecting another prototype leaves no stacked effect or canvas.

## Verification notes

`npx tsc --noEmit` and `npx eslint src/components/motion/ src/components/scene/`
are green. Playwright/SwiftShader proof is recorded in `/tmp/opencode/v3-proof`
(home liquid/disintegration/momentum/scroll clips, lab staging and OFF boot).
SwiftShader numbers are judged against the software tier only; hardware 60 fps
is **NOT MEASURED HERE**.

## QA remediation (C1, C2, M1, M2, M3)

- **C1** — `StationCarousel` renders its hit plane only on the research stage
  in FULL motion, and its handlers additionally require a visible parent. A
  hero drag on `/` therefore emits only `momentum start/end` (and an
  above-threshold `disintegration start`), never a ghost `carousel start`.
  `effects-gate` now dispatches an advisory `end` for the previous hero, arms
  an 1800 ms watchdog and ends everything on `pagehide`/hidden visibility.
  `Momentum` ignores its own advisory events and zeroes the impulse when the
  GSAP return starts, so no late second rotation remains.
- **C2** — `DisintegrationBurst` is a production FX-04 engine driven by
  `effectBus.signals.disintegration` and `field:v3-effect`, using
  `createVolumeSamples` at the existing 24/12/0 tier budget and deterministic
  precomputed ribbon arcs into the probe-tip ellipsoid (0.6 s out, 1.2 s peak
  dwell, 0.7 s back). The Knowledge Engine strata dim to 0.12 on the same
  beat. `boostScene` raises the inspector canvas only for the beat and removes
  the inline override afterwards.
- **M1** — FE-01's `uLiquid`, `uWarp` and `uTunnel` are written on both render
  tiers; the software tier keeps a tier-scaled Void→Graphite alpha (<=0.06)
  and a bounded tick layer revealed inside the lens. FX-05 also displaces the
  existing measurement layers vertically inside one bounded GSAP envelope.
- **M2** — on an inspector route the documented 8 mm slab is enlarged and
  centred into the x330..750 crop with an Alloy outline; the research overview
  keeps its V2 layout, caveats stay in DOM and the boost is beat-scoped.
- **M3** — the tunnel travel path always draws 12 partial 292° arcs on every
  tier (compact trims only scale after the beat), Alloy <=0.34 and one Glacier
  ring, with a larger receding radius so travel is measurable.

## QA r3 remediation

- **FX-04** — `DisintegrationBurst` now derives the inspector centre from the
  pathname when `activeStation` is null on a direct boot, scales the same
  ≤24/12/0 sample buffer into the mandated crop, runs a 1.75 s out/dwell/back
  beat with a paired `disintegration end` from `Momentum`, and boosts the
  inspector canvas only for the beat. No new particle system or hue.
- **FX-03** — `CameraRig` holds the pointer framing captured at drag start
  through the settle and returns it on the first real pointer move after the
  beat, so the settled frame matches a no-interaction ambient control.
- **FX-06** — the documented slab is further enlarged on inspector routes with
  a Frost key-lit outline; research overview layout and all caveats unchanged.
- **FX-07** — tunnel arcs are machined partial bands (4.2 radius / 0.36 width),
  anchored into the crop in front of the current camera target, driven by the
  advisory event as well as the bus, with a beat-scoped canvas boost. Still
  12 partial 292° arcs, Alloy ≤0.34 and one Glacier ring; no glow.
- **FX-05** — `uWarp` triggers from both `motionBus.phase` changes and raw
  scroll crossings of 0.22/0.42/0.68, with FE-01 following the camera so the
  bounded 340 ms envelope stays measurable at every waypoint.
- **V19** — software tier uses DPR 0.85, a simplified FE-01 fragment shader,
  no third depth layer, a smaller camera-following plane and a 28 fps ticker.
  Hardware DPR/ticker/shader are untouched.

## Final QA remediation (r3 / 016a727)

- **V04 research peak** — `DisintegrationBurst.tsx`: the inspector/research
  branch alone widens the precomputed ribbons (`half = 0.07`), scales the same
  ≤24/12/0 sample buffer to 2.0, raises Frost point size to 0.34–0.48 and
  point alpha to 0.9–1.0, and caps Alloy ribbon alpha at 0.35. The hero branch
  keeps its previously verified magnitudes and ambient-relative rest.
- **V05** — `LivingField.tsx` debounces boundary beats to one per 420 ms and
  shortens the envelope to 0.1 s + 0.18 s (280 ms, inside 260–420 ms), with a
  larger bounded canvas-only displacement; `shaders.ts` keeps the Void→Graphite
  warp alpha at ≤0.06 while increasing the domain warp to 0.5. DOM text and
  layout are untouched. The p≈0.71 boundary is visible in-scene but mostly
  outside the mandated crop because the hero canvas has scrolled away.
- **V07** — `TunnelTransition.tsx`: machined partial bands are 6.0 radius /
  0.62 width at Alloy 0.35 (one Glacier ring), anchored at x=2.8 on the
  overview and scaled to 0.5 at a station camera; >1-facet gating and the
  900 ms paired lifecycle are unchanged.
