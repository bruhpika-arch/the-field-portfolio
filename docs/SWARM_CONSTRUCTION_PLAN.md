# THE FIELD — Swarm Construction Experience: implementation plan

Owner: Principal Orchestrator. Date: 2026-12-13. Branch:
`feat/swarm-construction-experience` (from deployed `main` @ `6be8e02`).
`main` is not modified until browser verification passes.

## Inspection findings (verified in code)

### Regression from the V4 routing move — opening systems are dead on `/field`

All three opening systems still gate on the old home route `/`:

- `SwarmConstruction.tsx:114,168` — eligible only on `/`; never runs on `/field`.
- `arrival.tsx:109` — `homeLoad` only on `/`; the 3D assembly timeline never plays on `/field`.
- `CalibrationSequence.tsx:29,43,51` — same `/` gate.
- `SectionSync` marks `calibrationDone=true` for the `selector` section, so a
  selector-first visit would also suppress the field arrival after a pathname fix.

First fix slice therefore restores eligibility on `/field` (and keeps the
selector route out of calibration state). The selector landing gets its own
lite construction swarm (below), so `/` is not left without choreography.

### Current swarm (FX-10) — retain the mechanism, upgrade the choreography

Keep: SVG proxies over real DOM (`data-swarm` targets on the field hero),
content-always-in-DOM, skip button portalled into the rail slot, first-visit
persistence, touch tap-hold, reduced/off instant final state, `SwarmBridge`
committing arrival at completion.

Upgrade: one straight 700ms tween per cursor (mechanical), exits before its
strokes finish, no anticipation/overshoot/pauses, identical arrow glyphs,
no gesture causality beyond arrival coincidence, no 3D sync, no replay.
Acts 00–05 are not represented; `CalibrationSequence` currently force-jumps
the arrival to FINAL on a first visit, so the instrument is already formed
before any cursor acts.

### 3D arrival — retain, gate onto the swarm clock

`ArrivalProvider` (GSAP) already assembles truss → gimbals → core → probe →
iris → contour with a camera establishing move and calibration beats.
Plan: create its timeline paused; play it when the master swarm timeline
crosses the Engineer beat (`effectBus.signals.swarmProgress ≳ 0.4`, polled
at 120ms only while pending). Swarm end already commits FINAL via
`SwarmBridge`, and any skip settles both systems through `skipArrival()`.

## Target architecture

One master clock per route, one animation owner per property:

- **FIELD (`/field`)** — `SwarmConstruction` (anime.js timeline, DOM owner)
  is the master choreography: Act 00 void ticks → 01 Architect+Data guides →
  02 parallel construction (Typographer, Cartographer, Navigator, Material)
  → 03 Engineer connects the aperture anchor (dispatches the existing
  `clip` iris beat; arrival timeline plays) → 04 Supervisor alignment sweep →
  05 handover (`SwarmBridge` settles arrival, agents exit, final pulse via
  existing sweep beat). 8 agents: ARCHITECT, DATA, TYPOGRAPHER, ENGINEER,
  CARTOGRAPHER, NAVIGATOR, MATERIAL, SUPERVISOR — distinct SVG glyphs,
  labels, palette-derived colours, per-agent waypoint sequences with
  anticipation, overshoot (`outBack`/`back.out(1.4)` equivalents in anime),
  pauses at construction points, and staggered exits. Mobile: 4 agents,
  shorter paths (existing `mobile` reductions extended).
- **Selector (`/`)** — `SelectorSwarm` lite (§9): same cursor/proxy pattern,
  4 agents constructing masthead + portals, ≈3.2s, skippable into the rail
  slot, first-visit key `field:v4:selector-swarm-seen`, footer **Replay
  construction** control. No WebGL.
- **CalibrationSequence** yields silently (no skip-jump) while the field
  swarm owns the opening; normal scan returns on repeat visits.
- Reduced/OFF: neither swarm creates a timeline; final DOM/scene state only.

## Landing elevation (small, safe)

- FIELD hero: one restrained technical annotation cluster (bottom-right,
  new `data-swarm="annotations"` target the swarm constructs; generic
  factual labels only — no invented measurements). No scene geometry rebuild.
- Selector: faint measurement-grid backdrop + corner ticks (CSS only).
- Typography/scene/palette otherwise retained (V2/V3 preservation).

## Ownership (sequential slices, manager integrates)

| Lane | Files |
|---|---|
| Orchestrator/shared contracts | `src/types/**` (SwarmAgentId), `src/lib/effect-bus.ts` (read-only use), `section-sync.tsx`, docs, tests |
| Swarm Animation | `src/components/shell/SwarmConstruction.tsx`, new `src/components/shell/SelectorSwarm.tsx`, `src/app/globals.css` (swarm cursor styles) |
| 3D Scene | `src/components/scene/arrival.tsx`, `src/components/shell/CalibrationSequence.tsx` (yield logic), `SwarmBridge.tsx` (if needed) |
| Typography/Interface | `src/app/field/page.tsx` + `page.module.css` (annotations), `src/components/experiences/*` (selector grid + replay control) |
| QA/Performance | `docs/SWARM_QA_REPORT.md`, `docs/screenshots/swarm-proof/**` |

## Risks

Pathname/state coupling between selector → field journey; StrictMode
double-effects (existing deferred-flag pattern must be preserved);
anime.js API surface for multi-stop cursor keyframes; SwiftShader-only
visual judgement (no hardware fps claims); mobile hero crowding from the
annotations cluster (hidden <900px).

## Acceptance (browser, production build)

Fresh-context recordings/screenshots: void, first cursor, concurrent
construction, Engineer connect + instrument forming, supervisor sweep,
final composition, skip mid-flight (settled <1s, progress persisted),
reduced (no swarm DOM), off (no canvas), mobile selector + field,
replay on selector. 0 console/page errors. `npm run check` green.
Status: implemented and browser-verified 2026-12-13 — see `docs/SWARM_QA_REPORT.md`.
Not merged/deployed until the owner approves.
