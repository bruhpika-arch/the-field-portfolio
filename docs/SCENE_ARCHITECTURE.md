# THE FIELD — scene architecture

Owner: 3D Environment Engineer. Describes `src/components/scene/**` and the
capability probe in `src/lib/webgl-detect.ts`, aligned with the authoritative
`docs/ART_DIRECTION.md`.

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

## The Aperture Assembly (hero)

`ApertureAssembly.tsx` builds a layered, asymmetric machined object from
particular geometry, not repeated full circles:

| Element | Construction |
|---|---|
| Three gimbal bands | `createArcBandGeometry()` — a chamfered rectangular cross-section swept along 95–205°, 105–330° and 265–350°, each with its own centre offset, tilt and visible end caps. The dominant band starts near twelve o'clock so the upper-right quadrant stays open (C04). |
| Three segmented inner arcs | radii 1.12 / 1.30 / 1.46, 40–70° sweeps at three depths, with etched 5°/30° ticks merged into one geometry (≤72 marks) |
| Alloy truss | seven unequal `SegmentMesh` members; a thickened, bright dominant diagonal carrying the silhouette, tertiary braces, three bolt heads |
| Core | matte ceramic drum (r 0.42, length 0.55) with a recessed collar, occluding rear arcs |
| Probe | collar, shaft, conical tip and ceramic counterweight, aimed lower-right; one Glacier tip highlight and no emissive material |
| Optical layer | dark lens disc with six aperture blades; a single controlled specular, no flare |
| Measurement planes | two suspended frosted surfaces (1.6×2.4 vertical, 2.0×1.2 tilted horizontal), each with one datum rule and a corner registration mark |
| Measurement volume | `ContourField` — 12–18 partial isolines inside a ~1 unit ellipsoid at the tip, vertex-colour faded to Void by ~72% radius, plus ≤24 deterministic sample points |

`createContourVolumeGeometry()` deliberately uses partial sweeps with a gap.
There is no full-frame wallpaper contour field and no drifting particle lattice.

### Materials and lighting

`resources.ts` allocates one canvas-local set shared by all objects. Alloy is
metalness 0.62 / roughness 0.38 with a Frost-lifted Alloy colour; ceramic is
0.06 / 0.86; frosted sheets are unlit-diffuse at 0.12–0.17 alpha; the lens is
0.1 / 0.14. `color` values are derived only from `tokens`. No transmission,
emissive, bloom, fog or post-processing.

Exactly three directional lights plus a low ambient: Frost key upper-left/front
(1.75), Graphite fill from the right (0.46), and a Glacier rim from behind
whose intensity GSAP raises to 0.55 only while a station or the aperture is
engaged.

## Three station environments

`StationApparatus.tsx` places genuinely different apparatuses in world space
so the research index reads as one instrument stage, and direct inspector
routes can frame a single station without remounting geometry.

| Station | Geometry | Axis / behaviour |
|---|---|---|
| `parallm-pybamm` — Evidence Trace | five fanned source sheets with seeded abstract ruled lines, routed provenance polylines, stage discs and parameter nodes | near-profile oblique looking down ~15°; Alloy paths by default, Frost inspected sheet, Glacier only the selected path |
| `cheme-llm` — Knowledge Engine | four separated horizontal strata (Graphite→Alloy steps), faceted icosahedral core with edge wireframe, branching retrieval paths from a query node | top-down oblique ~22°; the selected retrieval path is animated by GSAP on a cloned Glacier line material |
| `battery-thermal` — Thermal Field | pouch-cell cross-section: casing, eight material strata, face plane and superelliptical isotherm bands, three selector discs | macro side elevation tilted ~6°; Frost→Alloy→Graphite contour steps, Glacier only for the selected documented metric |

No numeric results or temperature values are drawn in the canvas; all facts,
caveats and `Data unavailable` states are DOM text owned by the research and
interface agents. Interference is reserved for a documented throttle warning,
so it is not used decoratively. `STATION_LAYOUT` and `stationOffset()` keep
their exported signatures for camera choreography.

Selection, hover and per-station detail controls use invisible hit meshes and
GSAP/invalidate driven local visual state. `drei <Html>` tooltips were removed
to keep the HUD bands clear (C15).

## Camera choreography

`CameraRig.tsx` replaces the old discrete jump zones with a single continuous,
reversible path:

1. `FIELD_WAYPOINTS` — wide establishing (from `sceneConfig.camera.field`),
   oblique probe detail around `scrollProgress ≈ 0.5`, pullback near `1`.
   Adjacent waypoints are mixed with smoothstep, so there are no thresholds,
   hysteresis lockouts or jitter at boundaries.
2. Scroll-target changes are followed by frame-rate-independent exponential
   damping; mode/station changes are 900 ms `power2.inOut` GSAP tweens on the
   camera proxy. Both write the same `{px,py,pz,tx,ty,tz,fov}` object, which is
   the only place the camera is applied (`position.set` + `lookAt`).
3. An optional fine-pointer bias is bounded to ~2° and damped; it is disabled
   for touch and reduced motion.
4. Intro moves z 8.4 → 7.2 once over 1.6 s. Reduced motion starts at the final
   framing and uses `sceneConfig.reducedMotionDuration` for every tween, so the
   still composition is identical.
5. Station presets change axis deliberately (profile / top-down / side). The
   overview pulls back far enough to hold all three separated apparatuses.

GSAP touches camera and scene objects only; anime.js is never imported here.

## Performance

- `frameloop="demand"` is retained. The old always-on `DemandTicker` was
  removed: frames are requested only by GSAP `onUpdate`, pointer input, state
  changes and the damping loop while it is still converging.
- DPR tiers come from `sceneConfig.dpr`; antialias is disabled on mobile.
- Volume isolines use `sceneConfig.contourLines` (18/12/8) and sample points
  use `sceneConfig.particles` (24/12/0). Mobile also reduces ruled-line rows
  and isotherm bands.
- Geometry and materials are created once in `useSceneResources()`; component-
  specific buffers are memoised and disposed through `useDispose()`. Nothing is
  allocated per frame and there is no continuous spin or drift.

## Contract compliance

- Critical facts stay in DOM text; the canvas is supplementary.
- No fabricated data or decorative numeric plots.
- Scene colours are derived from `tokens`; interface CSS uses `var(--…)`.
- No sound, hover-only essential content, focus traps, bloom or glow.

## Known limitations

- WebGL probing is cached per page session; a lost context is handled only if
  React/Three throws, not by re-probing.
- The single console warning seen under Playwright,
  `THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.`,
  originates from `@react-three/fiber`'s internal store (`new THREE.Clock()`),
  not from this folder. No scene file constructs a `THREE.Clock`.
- Scene objects are supplementary pointer targets; the accessible text lists
  and inspector controls remain the primary interaction path.
