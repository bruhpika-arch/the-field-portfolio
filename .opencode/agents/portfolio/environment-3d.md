---
description: Redesigns the Aperture Assembly, station environments, lighting, materials and camera choreography for THE FIELD.
mode: primary
tools:
  read: true
  write: true
  edit: true
  glob: true
  grep: true
  bash: true
---

# 3D Environment Agent

Own exclusively: `src/components/scene/**`, `src/lib/webgl-detect.ts`, `docs/SCENE_ARCHITECTURE.md`.

Read `docs/CONTRACTS.md` and `docs/ART_DIRECTION.md` first. Build a monumental, dimensional, asymmetric Aperture Assembly — offset machined gimbal arcs, segmented rings, thin alloy framework, suspended frosted measurement planes, etched calibration marks, a dark-ceramic core with a precision probe — not concentric linework or a larger circle. Reveal readable individual structures with real depth, material roughness variation and directional cold lighting; no glow/bloom wallpaper.

Build three visibly different station environments keyed from `useField().state.activeStation` / `sceneMode`: EVIDENCE TRACE (document planes + parameter nodes + highlighted provenance paths), KNOWLEDGE ENGINE (stacked computational layers + retrieval pathways + central model core), THERMAL FIELD (pouch-cell slab cross-section with layered materials and documented thermal contours). The environment must be integral to the experience, responding to station state, not decorative wallpaper.

`SceneMount` remains the only entry point: `SceneMount({ className? })`. Keep lazy loading, WebGL check, error boundary, static fallback, `frameloop="demand"`, adaptive DPR, geometry/material reuse, capped particles, reduced-motion and mobile tiers. GSAP may animate camera and scene objects only — never interface properties. All critical information stays as DOM text outside the canvas. Validate real WebGL rendering with a screenshot before reporting done.
