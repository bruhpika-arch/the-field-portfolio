# THE FIELD — scene architecture

Owner: 3D Environment Engineer. This document describes `src/components/scene/**`
and the scene-related capability probe in `src/lib/webgl-detect.ts`.

## Entry point

`SceneMount({ className? })` is the **only** scene import other agents use. It is a
client component with no scene-specific props.

```
SceneMount
 ├─ next/dynamic(() => import("./CanvasScene"), { ssr: false })
 ├─ WebGL capability probe (hasWebGL)
 ├─ SceneErrorBoundary
 └─ SceneFallback (static CSS + SVG)
```

- `SceneFallback` renders immediately during SSR and while the canvas chunk loads.
- `hasWebGL()` is cached, SSR-safe, probes `webgl2` → `webgl` → experimental WebGL,
  and releases its probe context with `WEBGL_lose_context`.
- If WebGL is absent, or React/Three throws inside the canvas, the static fallback
  remains. No essential content lives in the canvas, so the page stays usable.
- `src/components/scene/index.ts` re-exports `SceneMount`, `SceneMountProps` and
  `SceneFallback`.

## Visual composition — "Aperture Assembly"

The subject is a physical-looking measurement instrument, not a sphere or logo:

- **Offset concentric rings** at four radii (3.05, 2.48, 1.92, 2.72) on separate
  depth planes with independent tilts. Brushed titanium bands, etched rims, and a
  restrained interference ring.
- **Distinct geometric planes** — two frosted translucent sheets at different
  depths, one dark ceramic annulus, and three wireframe calibration frames.
- **Central measurement probe** — collar, shaft, conical tip, lens and a dark
  ceramic counterweight, all sharing the titanium/ceramic material set.
- **Fine etched calibration markings** — 216 radial ticks (major every ninth),
  a sparser inner scale, and datum axes, all in one `BufferGeometry`.
- **Radial struts** tie the assembly into one engineered object.
- **Surrounding contour field** — two layers of harmonic isolines on rear planes.
- **Restricted particles** — a deterministic low-discrepancy point lattice behind
  the instrument, capped by the media tier.
- **Station apparatus** — three variants arranged around the aperture:
  evidence-provenance node network, layered knowledge-engine planes, and thermal
  isotherms. Hover/selection add a supplementary label (`drei <Html>`); no critical
  information is conveyed there.

Materials: `MeshStandardMaterial` for titanium/ceramic/probe, `MeshPhysicalMaterial`
without transmission for frosted glass, `MeshBasicMaterial` for faint interference,
`LineBasicMaterial` for etched and contour work. There is **no bloom, lens flare,
chromatic aberration, fog, post-processing or sound**.

## Resources and allocation

`resources.ts` creates one canvas-local `SceneResources` set:

- shared `RingGeometry`, `TorusGeometry`, `SphereGeometry`, `CylinderGeometry`,
  `ConeGeometry`, `PlaneGeometry` and `BoxGeometry`;
- shared materials for every surface and line type;
- an invisible `hitArea` material for stable pointer targets.

All are allocated once with `useMemo` and disposed on unmount. Component-specific
line geometries (calibration, contours, network edges, isotherms, frames) are also
memoised and disposed by their owning component. Nothing is allocated in
`useFrame`.

## State and interaction

All state comes from `useField()`; the scene never owns domain state.

- Hover over the aperture or a station calls `setHovered(...)`.
- Clicking a station calls `setActiveStation(id)` (which also selects it).
- Clicking the aperture clears focus and closes the inspector.
- `state.motion === "reduced"` stops all ambient drift, freezes contours and
  particles, and shortens every GSAP tween to
  `sceneConfig.reducedMotionDuration` (settled, not oscillating).

## Camera choreography (GSAP only)

`CameraRig` drives a plain `{px,py,pz,tx,ty,tz}` proxy with GSAP and applies it in
`useFrame` via `camera.position.set` + `camera.lookAt`. GSAP touches **camera/scene
only**; anime.js is never imported here.

Priority rules:

1. `sceneMode` presets come from `sceneConfig.camera` and always establish the base
   framing. `inspector` and `stations` modes take priority over scroll movement.
2. In `field` mode, `state.scrollProgress` (clamped, reversible) is **quantised**
   into four zones (thresholds `0`, `0.3`, `0.58`, `0.84`). Only crossing a boundary
   retargets the camera; between boundaries the camera deliberately pauses. Zone
   offsets are small dolly/pan movements, applied with `power2.inOut` easing and
   `overwrite: "auto"`, so reversing scroll reverses the movement.
3. `selected`/`hovered` stations add a small focus bias in field/stations modes
   (suppressed in inspector mode so it cannot fight the reading panel).
4. Reduced motion keeps the same zone targets but settles instantly.

`AssemblyRig` uses separate GSAP tweens for the assembly group's position and
scale per `sceneMode` (inspector shifts and shrinks it; stations and quiet pull it
back). It never animates DOM or interface properties.

## Performance

- `frameloop="demand"`. `DemandTicker` calls `invalidate()` at ~30 fps only when
  motion is full, and once on mount/reduced-motion changes. GSAP tweens and pointer
  handlers also invalidate.
- DPR is capped from `sceneConfig.dpr` per media tier: desktop `[1,2]`, tablet
  `[1,1.5]`, mobile `[1,1.25]`.
- Particle and contour counts come from `sceneConfig.particles` and
  `sceneConfig.contourLines`. Mobile uses 48 points and 9 near isolines.
- `antialias` is disabled on mobile; `powerPreference: "high-performance"`.
- The canvas chunk is lazy-loaded and client-only; the fallback is dependency-free.
- All animation is bounded amplitude; no continuous particle regeneration.

## Contract compliance

- Every critical fact is DOM text outside the canvas; the scene is decorative.
- No fabricated data is rendered.
- GSAP: camera/scene only. anime.js: not used in this folder.
- Scene colours come from `tokens`; interface/CSS uses `var(--…)` custom properties.
- No sound, no hover-only essential content, no keyboard focus traps (the canvas
  is supplementary and the fallback is `aria-hidden`).

## Known limitations

- WebGL probing is cached per page session; a context loss after initial load is
  handled by the error boundary only if React/Three throws, not by re-probing.
- `drei <Html>` labels are supplementary DOM overlays; they are intentionally
  small and pointer-inert.
- The scene cannot be meaningfully unit-tested under jsdom; the static fallback is
  the testable surface.
