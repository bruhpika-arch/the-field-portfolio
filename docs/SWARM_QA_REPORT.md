# Swarm Construction Experience — QA & performance report

**Date:** 2026-12-13. **Reviewer:** Principal Orchestrator (manager review
of three specialist audits + independent browser verification).
**Branch:** `feat/swarm-construction-experience` from deployed `main`
@ `6be8e02`. Commits: `f4bc7b4`, `7720941`, `c3476f5`, `c7bbdf2`, `368a805`
+ this close-out.

## Verdict

**Verified on branch — ready for owner review / merge.** The FIELD opening
again constructs itself (it was dead code after the V4 route move), now as
one shared timeline: 8 palette-only cursor agents with physical waypoint
routes draw causal proxy strokes over the real DOM, the Engineer connects
to the live projected aperture anchor, and the GSAP 3D arrival forms the
instrument in sync. The selector landing has its own lite construction
swarm with replay. Not merged to `main` in this run (per brief §13).

## What was broken, what changed

**Pre-existing P0 (found by all three audits):** swarm, GSAP arrival and
calibration all gated on the old home route `/`, so on `/field` nothing
played — the instrument simply appeared formed.

- Re-pointed all three to `/field` via shared constants
  (`src/lib/swarm-shared.ts`); `SectionSync` no longer consumes field
  arrival state for the selector route.
- `CalibrationSequence` now yields to the swarm *without* force-skipping
  the arrival (previously it jumped the instrument to FINAL at t=0).
- Arrival timeline plays when swarm progress crosses the Engineer act
  (`SWARM_ARRIVAL_GATE = 0.5`, polled only while pending);
  `SwarmBridge` commits FINAL on the swarm's own completion only —
  advisory gate ends (value-less) can no longer settle it mid-flight.
- Effects gate: horizon watchdog for swarm (9s) instead of 1.8s, and no
  advisory end for swarm/momentum heroes.

**Choreography (FIELD):** 8 agents (Architect, Data, Typographer,
Cartographer, Engineer, Material, Navigator, Supervisor) with distinct
palette glyphs; routes are glide → anticipation pullback → overshoot
strike (`back.out`) → dwell while strokes draw → exit, with curved
mid-stops on multi-stop agents. Act 00 calibration crosses, Act 03
Engineer connect (live anchor lerp + existing iris `clip` beat), Act 04
Supervisor sweep, Act 05 handover. Mobile: 4 agents, ×0.72 clocks.
Replay (`REPLAY ASSEMBLY` in the rail slot) re-performs the construction
proxies over the final DOM; it deliberately does not reset the 3D arrival.

**3D assembly:** per-part transforms derived from existing arrival scalars
(truss slide-in staggered, gimbal radial lock + wider settle, inner-ring
sweep, core yaw settle, probe slide, iris radial slide, bolt-in
joints/collar/counterweight, gated Glacier tip). No new materials, no new
writers — `useFrame` still owns every Object3D property. Anchors
(inner ring / core / tip) project in-canvas to client pixels
(`AnchorProjector`, rect cached per size) for the Engineer cursor.

**Hero elevation (hero-local only):** title de-tombstoned by width (2
lines at 1440px, size freeze untouched), scale→kicker chain connected,
desktop object shifted into the right void, DATA-constructed annotation
cluster (`Aperture Assembly`, factual labels only), tip scale 0.045→0.065,
contour alpha within existing ceilings. Selector: fits 900px height,
broken-ring FIELD miniature.

## Browser evidence (production build, Chromium + SwiftShader)

Full scripted pass: **all checks PASS, 0 console/page errors.**
Recording: `docs/screenshots/swarm-proof/clips/field-swarm-construction.webm`
(20s). Screenshots in `docs/screenshots/swarm-proof/`: act00 void, act01
first cursor, act02 concurrent (5 chips incl. Engineer locked at
872,379 on the live anchor with coordinate readout, frame/underlines/
annotations being drawn), act03, final, replay, field reduced/off,
mobile mid/final, selector act01/replay/mobile.

Verified: 8-agent legend; ≥2 concurrent chips; canvas mounts; skip via
rail button settles and persists seen; replay restarts; selector chips,
skip, footer replay; REDUCED (no visible chips, `data-motion=reduced`)
and OFF (no chips, no canvas) on both landings; mobile legend ≤4 agents,
no horizontal overflow.

### Performance (honest labelling)

SwiftShader (ANGLE/Subzero), canvas backing 1199×659 (software DPR tier
detected correctly): frame times sampled via rAF — **during swarm mean
116ms / p95 150ms; idle after swarm mean 103ms / p95 117ms**. The scene is
software-raster-bound in this harness with or without the swarm; the swarm
adds no measurable cost over idle. **Hardware-GPU fps NOT MEASURED** and
not claimed. Structural costs are bounded: one GSAP timeline, ≤8 chips,
cached SVG group list (no per-frame DOM queries), cached projector rect,
no new render loops (follow rAF already existed and is cached now).

## Known limitations / next steps

1. **Replay is proxies-only** (v1): the 3D instrument does not re-form on
   replay (arrival stays FINAL). A scene restart API is the recorded
   phase-2 if the owner wants full re-assembly.
2. **Arrival tail vs swarm end:** arrival plays from the 0.5 gate; its
   last beats (glow/sweep tail) land around swarm handover and the bridge
   settle truncates at most the final beat-sweep reset — visually
   indistinguishable at handoff in captures.
3. **Type underlines** strike from the first Typographer stop with
   per-line stagger; at 9fps SwiftShader the causal sync reads looser
   than at hardware frame rates (wall-clock GSAP is correct; capture
   timing in this harness lags nominal).
4. **V3 V01–V20 still not re-issued for HEAD** (see `docs/V4_QA_REPORT.md`
   limitations; V05 FAIL stands, hardware fps unmeasured). The r5 packet
   remains the path to a fresh V3 verdict.
5. Dead arrival fields (`gimbalC`, `planes` with no meshes) left untouched
   — removing them is a cleanup for a dedicated 3D pass.
