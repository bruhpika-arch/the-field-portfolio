# THE FIELD — visual redesign execution plan (2026-11-28)

Owner: Portfolio Manager (main OpenCode session). This is a redesign of the existing implementation, not a rewrite. Preserve verified project data, routes and working architecture.

## Verified environment

- OpenCode v2.4.2; `opencode/hy4-flash-free` (Hy4 flash Free) is active and available; subagents inherit it (no model IDs invented).
- Main session has a `subagent` tool and acts as Portfolio Manager; specialists are launched with explicit path ownership from `docs/CONTRACTS.md`.
- Playwright MCP's default Chrome channel is unavailable; local Playwright CLI with bundled Chromium (`npx playwright screenshot --browser chromium`) works and is used for visual QA.
- Working tree had one pre-existing user change (`.gitignore` + `.vercel`); it is preserved untouched.
- Local Next.js 16 guides in `node_modules/next/dist/docs/` are authoritative.

## Phase 1 — Discovery and baseline (complete)

- Inspected repository, git history, remotes (`git@github.com:bruhpika-arch/the-field-portfolio.git`), README, docs, QA report, all routes/components/scenes/data, and ran the app on :3001.
- Captured baseline screenshots in `docs/screenshots/baseline/`.
- Independently verified the real upstream READMEs for ParaLLM-PyBaMM, ChemEng_finetuning and Thermal_throttling_comparison. Existing descriptions, caveats and figures match; no invented data was introduced and none should be added.
- Confirmed visual problems: flat concentric linework masquerading as an instrument; wallpaper 3D; oversized hero name; repetitive contour field; three identical station scenes; card-grid research index; opaque inspector control panel covering the scene; HUD overlap; generic typography.

## Phase 2 — Art direction and architecture

- Self-hosted Bodoni Moda, Inter Tight and IBM Plex Mono in `public/fonts/` (no runtime font service).
- Creative Direction agent authors `docs/ART_DIRECTION.md`; manager approves before parallel implementation.
- Shared contracts and non-overlapping ownership in `docs/CONTRACTS.md`.
- Agents: Creative Direction; 3D Environment; Research Visualisation; Interface & Interaction; QA & Performance (independent review).

## Phase 3–5 — Core environment, research visualisations, interface (parallel)

Three implementation agents work concurrently on disjoint paths. Each imports shared APIs from `docs/CONTRACTS.md`; no agent commits. Manager integrates.

## Phase 6 — Profile and signal

Interface agent refines editorial pages using `src/data/site.ts` only; no private identifiers.

## Phase 7 — QA and visual iteration

QA agent independently reviews `npm run check`, all seven routes, interactions, reduced motion, WebGL fallback, responsive layouts, console errors, scientific integrity and privacy, captures `docs/screenshots/final/**`, and records verdicts in `docs/QA_REPORT.md`. Manager fixes rejected items and QA re-verifies.

## Phase 8 — Final integration

Manager personally inspects every route at desktop, tablet and mobile sizes against the acceptance criteria, reviews the final diff for secrets/generated files, makes incremental commits on `main`, and reports honestly about push/deployment status.

### Outcome (2026-11-28)

- All five specialists were actually launched: Creative Direction authored the authoritative `docs/ART_DIRECTION.md`; 3D Environment, Research Visualisation and Interface & Interaction implemented disjoint path assignments; QA & Performance reviewed independently and initially **rejected** two blocking mobile criteria (C06 label collision, C14 inspector band/dock contract). The manager routed fixes to the owning agents, rebuilt, and QA re-verified with a **PASS** verdict across C01–C20.
- Real console errors found in the baseline (hydration mismatch, inspector unmount race) are gone; only a dependency-internal `THREE.Clock` deprecation and intermittent Next CSS-preload warnings remain.
- `npm run check` passes: typecheck, lint, 9/9 tests and a 13-route production build.
- Documented non-blocking deviations: continuous damped scroll (stable, C19 passes) instead of quantised zones with lockout; 5 mobile scale ticks; long reading aside below the scene band. Tablet touch targets were extended to ≤900px as a final accessibility polish.

## V3 motion experience layer (2026-11-29)

- Created and checked out feature branch `feat/v3-motion-experience` from the QA-passed V2 `main` baseline. User's uncommitted `.gitignore` change and generated `AGENTS.md` preserved.
- Inspected the supplied `califa/swarm-site` reference (Vite/React, scroll-driven cursor agents drawing DOM/SVG); only the *idea* is borrowed. THE FIELD version is original choreography over real accessible DOM.
- Creative Direction authored `docs/V3_SPEC.md` (FX-01…FX-10, swarm phases A–F, six-waypoint flythrough, interaction contracts, NORMAL/REDUCED/OFF, Motion Lab, QA V01–V20). Manager approved it after reconciling the effect bus into manager-owned `src/lib/effect-bus.ts`.
- Shared contracts in `docs/V3_CONTRACTS.md`; manager implemented the foundation (four motion preferences with OFF/motionOff, legacy `full`→`normal` migration, `effectBus` with liquid/momentum/disintegration/genie/tunnel/clip/flip/carousel/swarm signals, pointer velocity feed).
- Implementation agents launch with disjoint ownership: 3D/Motion (`src/components/motion/**`, `src/components/scene/**`), Interface (`/motion-lab`, shell, UI, globals, home), Research (station integrations/data). QA follows with recorded proof.

## Motion correction (owner's follow-up brief, 2026-11-28)

### Phase M1 — Diagnosis (complete)

`docs/MOTION_DIAGNOSIS.md` records real-browser verification: OS `prefers-reduced-motion` is detected correctly (`MOTION / REDUCED` is the visitor's own preference), the manual toggle is binary and non-persistent, idle full-motion frames are pixel-identical (FFmpeg PSNR `inf`), and pointer/scroll responses are too subtle or purely camera-based. No implementation was changed during diagnosis.

### Phase M2 — Art direction approval (complete)

Creative Direction authored `docs/MOTION_DIRECTION.md` (authoritative for motion/interaction). Manager review required and received three amendments: a legible continuous ambient loop (≥2/255 mean frame difference at 500 ms in FULL), visibly larger pointer response (±4° parallax, 0.18-unit field disturbance), and a continuous ticker at ~60 fps desktop / ~30 fps mobile in FULL with `demand` reserved for REDUCED/fallback. **Manager approval recorded: 2026-11-28.** Typography, palette, project facts and routing are explicitly unchanged.

### Phase M3–M8

Manager implements the shared motion foundation (types, provider, scroll/pointer bus, motion preference persistence). Three implementation agents work in parallel on scene, research stations and interface/kinetic type with disjoint ownership. QA captures Playwright video + FFmpeg frame-difference proof and reviews independently. Final integration, commit, push and live verification by the manager.

### Outcome

- All five specialists were invoked again: Creative Direction authored and twice amended `docs/MOTION_DIRECTION.md`; 3D Environment, Research Visualisation and Interface & Interaction implemented the living scene, animated station instruments and kinetic type/nav; QA & Performance initially **rejected** M01 (ambient motion not consistently legible), M07 (energy decay too slow), M06 (no phase HUD/anchors) and M20 (frame budget), then independently re-verified every fix. Final verdict: **CLEAN PASS** on M01–M20.
- Proof packet: 10 Playwright WebM recordings and 65 FFmpeg frame-pair PNGs in `docs/screenshots/motion/` with `manifest.md`. Idle full-motion object-region deltas 2.59–4.11/255; reduced idle byte-identical; scroll energy zero by 327 ms with no prevented events; six phase labels/anchors with `aria-current` mirroring.
- Documented limitation: the hardware-GPU tier (~60 fps, p95 ≤33 ms) is **NOT MEASURED HERE** — this container only has SwiftShader. The measured software-tier fallback (mean 36.1 ms, ~28 fps, bounded jank) passes its explicit budget.
- Commits: `9025939`, `9843453`, `faa961e`, `083b25d`, `0242796`, plus the final QA proof commit.

## V4 multi-experience portfolio (registered 2026-12-13) — PLANNED, not started

- Owner brief adds a future milestone: transform THE FIELD from a single-design portfolio into a multi-experience portfolio — an interactive experience selector (master homepage) opening four independently art-directed experiences (THE FIELD, THE EDITORIAL, THE TERMINAL, THE LAB) over one shared portfolio content source. **Status: PLANNED — DO NOT IMPLEMENT.** Authoritative entry: `docs/ROADMAP.md` §V4; actionable checklist: `docs/TODO.md`; architecture reservation: `docs/CONTRACTS.md` §"Future reservation — V4".
- Dependencies recorded in the brief: V2 visual foundation approved (done — QA-passed baseline above), V3 motion layer approved (done — `docs/QA_REPORT.md` final PASS; V05 non-blocking FAIL and hardware-GPU NOT MEASURED remain documented), shared portfolio content architecture reviewed (not yet), design/research phase approved (not yet), and explicit owner instruction (not given). Satisfied dependencies do not authorise starting V4 early, and no V4 work is done during V2/V3 follow-ups.
- Current routing is frozen until the routing review in `docs/TODO.md` §B/C: today `/` is THE FIELD home, with `/research`, `/research/[slug]`, `/profile`, `/contact`, `/motion-lab` live. The brief's proposed `/field`, `/editorial`, `/terminal`, `/lab` split (selector at `/`) is a proposal to evaluate, not a decided migration; direct URLs and history for existing routes must be preserved whatever is decided.
- Documentation-only registration: no routes, data modules, components or styles were changed for V4. When the gate passes, the Portfolio Manager will coordinate the specialist agents listed in `docs/ROADMAP.md` §8 with explicit file ownership, after which this plan gains a V4 execution section.

### V4 detailed brief registration (2026-12-13, second owner brief) — still PLANNED, not approved to implement

- Owner supplied the detailed V4 implementation specification (exact selector Sequences A–C, per-experience animation systems for THE FIELD/THE EDITORIAL/THE TERMINAL/THE LAB, 0.8–1.8 s switching transition, global animation-quality rules, lazy per-experience loading, agent roster incl. Motion and Transition Agent, and eight required screen recordings as proof — static screenshots explicitly not accepted) plus a moodboard image as initial art-direction/composition reference (not a pixel-perfect spec). Integrated into `docs/ROADMAP.md` §3A–§3D/§8–§10, `docs/TODO.md` §B/§D/§E, and `docs/CONTRACTS.md` V4 reservation. THE FIELD is specified as reuse of the approved V2/V3 implementation, not a rebuild.
- The brief restates the gate: V4 does not execute until V2/V3 are completed, tested, approved and committed (recorded complete per QA above and on `main` history) **and** the owner explicitly approves the phase — this registration is not that approval, the shared-content review and prototype-approval gates remain open, and no V4 implementation, routing change or data-layer change was made for this registration. Pre-existing unrelated uncommitted `src/` worktree changes present at registration were left untouched.


## V4 multi-experience portfolio — execution (2026-12-13, branch)

Owner approved V4 implementation on 2026-12-13. Work executed on
`feat/v4-multi-experience-and-motion-revalidation` (worktree `the-field-v4`)
from the QA-passed `main` baseline; `main` untouched, nothing merged.
Orchestration, routing decision and ownership: `docs/ORCHESTRATION_V4.md`.
Slices: shared profile content extraction (`src/data/profile.ts`, consumed
by ProfileDocument/ExperienceEntries/WebCV); `/` experience selector +
FIELD home moved to `/field` + layout-mounted 0.96s switch transition +
FX-09 traverse/inspector carousel-beat wiring; EDITORIAL / TERMINAL / LAB
experiences over the same data layer; Motion Lab Normal/Reduced/Off
transport with production-component reuse (FX-01/06/08) and global-OFF
override; sitemap/canonicals. Verification: `npm run check` green
(26 tests), production build 18 static routes, 35/35 Chromium checks with
recordings + screenshots in `docs/screenshots/v4-proof/` — full verdict and
stated limitations (V01–V20/V05/hardware-fps not re-claimed) in
`docs/V4_QA_REPORT.md`. Next: owner visual review; r5 V3 re-measurement
packet; full eight-recording V4 proof packet; merge decision.


## Swarm Construction Experience (2026-12-13, branch)

- Inspection found the FX-10 swarm, GSAP arrival and calibration all gated
  on the pre-V4 home route `/`, i.e. dead on `/field` since V4. Restored on
  `/field` via shared constants, gated the 3D arrival onto the swarm clock
  (Engineer act), and stopped calibration force-settling the instrument.
- Rebuilt the choreography: 8 palette-glyph agents with anticipation /
  overshoot / dwell waypoint routes, causal proxy strikes, Engineer locked
  to a live projected aperture anchor, sequential per-part 3D assembly
  transforms, hero elevation (de-tombstoned title, connected scale chain,
  annotation cluster), and a lite selector construction swarm with replay.
- Verified in Chromium against the production build (all checks pass,
  0 console errors, recording + act screenshots in
  `docs/screenshots/swarm-proof/`); hardware fps NOT MEASURED (SwiftShader
  only, idle ≈ during-swarm frame times). Full verdict and limitations in
  `docs/SWARM_QA_REPORT.md`. Branch `feat/swarm-construction-experience`;
  merge/deploy on owner approval.
