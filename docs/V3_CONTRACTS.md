# THE FIELD V3 — shared contracts

Branch: `feat/v3-motion-experience`. V2 on `main` is the stable, QA-passed baseline. Do not rewrite V2 identity: fonts, six-colour palette, project facts, routing, HUD bands and responsive layout are frozen unless an interaction requires a minimal adjustment, which must be recorded here.

## Ownership (non-overlapping)

| Agent | Exclusive files |
|---|---|
| Portfolio Manager | `src/types/**`, `src/lib/**` (incl. new `effect-bus.ts`), `src/hooks/**`, `src/components/field-provider.tsx`, `src/components/scroll-probe.tsx`, `src/components/section-sync.tsx`, `src/data/site.ts`, root configs, `README.md`, all `docs/` except specialist-owned docs, tests |
| Creative Direction | `docs/V3_SPEC.md` (read-only on implementation) |
| 3D / Motion Environment | `src/components/motion/**` (new effect components), `src/components/scene/**`, `docs/SCENE_ARCHITECTURE.md` |
| Interface & Interaction | `src/app/motion-lab/**` (new), `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `src/app/page.module.css`, `src/components/shell/**`, `src/components/ui/**`, `src/components/profile/**`, `src/components/contact/**`, `src/app/profile/page.tsx`, `src/app/contact/page.tsx`, `docs/DESIGN_TOKENS.md` |
| Research Visualisation | `src/data/projects.ts`, `src/data/parallm.ts`, `src/data/cheme.ts`, `src/data/thermal.ts`, `src/components/inspector/**`, `src/components/research/**`, `src/app/research/**`, `docs/RESEARCH_DATA.md` |
| QA & Performance | `docs/QA_REPORT.md`, `docs/screenshots/v3-proof/**` (read-only on implementation) |

No agent commits. The manager integrates, commits on the V3 branch, and merges only after review.

## Motion settings (manager-owned)

- `MotionPreference = "auto" | "normal" | "reduced" | "off"`. UI labels: AUTO / NORMAL / REDUCED / OFF. Legacy stored value `full` is migrated to `normal`.
- `MotionSetting` stays `"full" | "reduced"` for compatibility. `auto`/`normal` resolve to `"full"`; `off` and `reduced` resolve to `"reduced"`. When preference is `off`, `state.motionOff === true`.
- Provider writes `document.documentElement.dataset.motion = motionOff ? "off" : state.motion` and persists the preference in `localStorage` under `field:motion-preference`.
- **Canonical animation guard:** `const animated = state.motion === "full" && !state.motionOff`. Any component checking only `state.motion === "full"` must be updated to include `!state.motionOff`; anything checking `=== "reduced"` already covers OFF and must use a smaller/zero duration if it should be fully static.
- REDUCED = simplified camera, no stagger/parallax/particles, same final composition. OFF = static scene, no arrival, no ambient loop, normal navigation and all DOM content.

## Shared effect bus (manager-owned, to be implemented)

`src/lib/effect-bus.ts` exports `EffectId`, `EffectSignals`, `EffectBus`, `createEffectBus()`. The provider creates one instance and exposes `effectBus` via `useField()`.

```ts
type EffectId = "liquid" | "flythrough" | "momentum" | "disintegration" |
  "genie" | "flip" | "tunnel" | "clip" | "carousel" | "swarm";

interface EffectSignals {
  time: number;
  liquid: { x: number; y: number; vx: number; vy: number; strength: number };
  disintegration: number; // 0..1 trigger, damped back to 0
  genie: number;          // scroll distortion amount, 0..1
  tunnel: number;         // station-entry travel, 0..1
  clip: number;           // iris reveal, 0..1
  flip: number;           // specimen flip/explode, 0..1
  carouselIndex: number;  // 0..2
  swarm: number;          // construction progress, 0..1
}
```

Bus API: `setLiquid(x, y, vx, vy)`, `trigger(id, value)`, `setCarouselIndex(index)`, `setSwarmProgress(p)`, `advance(dt)` (called once per frame from the existing scene ticker; damps one-shot triggers and accumulates time). Consumers read `effectBus.signals`; no per-frame React state.

Cross-domain events: `window.dispatchEvent(new CustomEvent("field:v3-effect", { detail: { id: EffectId, action: "start" | "end" | "replay", value?: number } }))`. DOM components dispatch; scene components listen. Events are advisory; DOM text remains authoritative.

## Ten effects — integration targets

| # | Effect | Primary owner | Integration point |
|---|---|---|---|
| 01 | Liquid Cursor Reveal | 3D (+ research DOM mirror) | `src/components/motion/LiquidReveal.tsx` in hero scene; research alternative-state reveal via `field:v3-effect` |
| 02 | 3D Page Flythrough | 3D | `CameraRig.tsx` designed waypoint path, velocity energy from `motionBus` |
| 03 | Object Click Momentum | 3D | `ApertureAssembly.tsx` drag/flick with damped inertia; one research object |
| 04 | Particle Disintegration | 3D + Interface | `src/components/motion/Disintegration.tsx`; name/geometry reveal and station transitions |
| 05 | Genie Scroll | 3D | `src/components/motion/GenieScroll.tsx`; selected phase boundaries only |
| 06 | 3D Specimen Flip | 3D + Research | `src/components/motion/SpecimenFlip.tsx`; thermal cross-section, documented layers/illustrative labels |
| 07 | Hyperspace Tunnel | 3D | `src/components/motion/TunnelTransition.tsx`; station entry/exit |
| 08 | Clip-path Reveal | Interface (+ 3D iris) | shell/motion CSS + Aperture iris mask |
| 09 | Cylinder Carousel | 3D + Research | `src/components/motion/StationCarousel.tsx`; three stations snap front-facing |
| 10 | Swarm Construction | Interface | `src/components/shell/SwarmConstruction.tsx`; first visit only, skippable, persistent |

## Motion Lab

New production-adjacent route `/motion-lab`, owned by Interface. Ten independent prototypes, one active at a time, each with: name, live preview, controls, replay, reset, performance estimate, reduced-motion preview. Prototypes may import components from `src/components/motion/**` and research components, but must not alter production routes. Add a discreet dev-only link from the shell (not part of primary nav).

## Motion Lab registry contract

The 3D agent owns `src/components/motion/lab/registry.ts`:

```ts
export interface LabPreviewProps { active: boolean; reduced: boolean }
export interface LabPrototypeEntry {
  id: V3EffectId; name: string; purpose: string; perf: string;
  Component: ComponentType<LabPreviewProps>;
}
export const labRegistry: Record<V3EffectId, LabPrototypeEntry>;
```

Each prototype component must dispose timelines/listeners/geometry on unmount and respect `reduced` by showing the static end state. The Interface agent imports this registry (via `next/dynamic` where useful) for `/motion-lab`; it must not create a competing effect implementation.

## Non-negotiable

1. All critical facts, caveats and `Data unavailable` states remain DOM text; canvas effects never assert numbers.
2. No scroll hijacking, no focus traps, no forced long sequences; every effect skippable and reversible.
3. One orchestration owner per property: GSAP for scene/camera, anime.js for interface micro-interactions, refs for frame values.
4. GPU-friendly shaders, bounded particle counts, lazy activation, mobile/tablet tiers, WebGL fallback, proper dispose/cleanup.
5. Visual proof (video or frame differences) required before claiming any effect works.
6. Preserve the user's uncommitted `.gitignore` change and generated `AGENTS.md`.
