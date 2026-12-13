# THE FIELD V4 — QA & verification report (branch `feat/v4-multi-experience-and-motion-revalidation`)

**Date:** 2026-12-13. **Reviewer:** Principal Orchestrator (manager review of
swarm audits + independent browser verification). **Base:** `main` @
`31d8898` + branch commits `5a6d240` … (see git log).

## Verdict

**V4 implementation verified on this branch — awaiting owner visual review
before merge.** All automated checks pass and every interactive claim below
was exercised in a real Chromium build against the production build.
This does **not** re-issue the V3 V01–V20 PASS for HEAD (see Limitations).

## Automated evidence

- `npm run check` — typecheck ✅, lint ✅ (0 errors/warnings), vitest
  **7 files / 26 tests** ✅ (added `motion-lab.test.tsx` 4 tests,
  `v4-experiences.test.ts` 5 tests), `next build` ✅ — 18 routes, all static
  (`/`, `/field`, `/editorial`, `/terminal`, `/lab`, preserved routes).

## Browser evidence (Chromium, production build, SwiftShader)

35/35 scripted checks PASS, 0 console/page errors in every context.
Recordings: `docs/screenshots/v4-proof/clips/journey-selector-field-switch.webm`
(42s: selector → hover preview → transition overlay → `/field` canvas →
SKIP → SWITCH EXPERIENCE → selector with Last-visited marker) and
`terminal-commands.webm` (boot → `projects` → unknown command → `open 3` →
inspector). Screenshots: selector (desktop/hover/mobile), field
(arrival/home/reduced/off), editorial, terminal boot, lab desktop +
exploded, motion-lab top — all in `docs/screenshots/v4-proof/`.

| Area | Verified |
|---|---|
| Selector `/` | 4 portals `/field /editorial /terminal /lab`; invitation + owner/discipline; hover sets `data-preview`; mobile first tap previews only, second tap enters `/lab`; no horizontal overflow at 390px |
| Switching | Overlay `[data-experience-transition]` appears on portal/rail switch (~0.96s); lands on `/field` with 1 canvas; SWITCH EXPERIENCE returns to `/`; last-visited preference persisted + marked |
| FIELD `/field` | Existing V2/V3 home reused verbatim (moved route); canvas mounts; conclusion `data-motion=reduced` static content, `off` → **0 canvases**, full DOM |
| EDITORIAL | H1 owner, project articles from shared data, documented-results caveats, thermal chart figure with provenance caption |
| TERMINAL | Boot completes/skips; `projects` lists stations; unknown command answers helpfully; **`open 3` navigates to `/research/battery-thermal`** (index `03`/`3` both accepted) |
| LAB | Specimen assembled→exploded status + strata separation; documented datasets; explicit unavailable-data cards; materials table values verbatim |
| Motion Lab | 10 cards × Replay/Reset/Normal/Reduced/Off; FX-01 Off → static list; FX-10 Reduced → no swarm cursors; FX-09 Next → Front 02; global OFF holds cards static |
| Direct URLs | `/research`, `/research/[slug]`, `/profile`, `/contact`, `/motion-lab` unchanged and built static |

## Swarm audit findings disposition

Three read-only audits (V2/V3 integration, motion architecture, perf/QA)
were reviewed against code before acting:

- **Fixed:** Motion Lab tri-state transport + global-OFF override +
  offscreen pause + remount reset; FX-01/FX-08 production-component reuse;
  FX-06 documented layers only; carousel Next/Previous mapping; momentum
  `aria-valuenow` + keyboard clamp/reduced guard; flythrough live-region
  chatter; genie text-never-warped structure; swarm reduced final state;
  MotionToggle AUTO labelling (real OS setting via `useReducedMotion`);
  profile/contact canonicals; sitemap V4 routes; FX-09 selection→carousel
  beat wiring (traverse links + inspector navigation mirror into
  `effectBus.carouselIndex` + gate dispatch).
- **Spec reconciliation (docs):** V12/lab status, NORMAL-default semantics,
  swarm palette exception, waypoint retiming — recorded in
  `docs/ORCHESTRATION_V4.md`; V3_SPEC text amendments remain a docs task
  for the owner-approved follow-up (not silently rewritten here).

## Limitations — what is NOT claimed

1. **V3 V01–V20 at HEAD (~`31d8898`+branch) is NOT re-verified.** The
   `docs/QA_REPORT.md` PASS covers `2f99ecc`. Post-QA hero/research changes
   (`a6a0263`, `1514d80`, `31d8898`) stale most pixel deltas. This run
   re-verified lab transport/modes and journey presence only (canvas count,
   console cleanliness, DOM signals) — no FFmpeg crop re-measurement.
2. **V05 Genie remains the documented non-blocking FAIL.** Warp code is
   unchanged; framing changed, so its status at HEAD is unknown until a
   calibrated re-measure (r5 packet) is run.
3. **Hardware-GPU fps NOT MEASURED.** All browser evidence here is
   headless Chromium + SwiftShader. Lab fps readouts are display-rate
   counters, labelled as such — never WebGL fps.
4. **OS `prefers-reduced-motion`:** the provider's NORMAL default (owner
   decision `2d423bb`) does not follow the OS on a fresh visit; AUTO does.
   CSS media queries still suppress CSS animation. Recorded deviation from
   V3_SPEC §6 — needs an owner decision, not a silent flip.
5. **Stored-OFF hydration flash** (~1 frame of `data-motion=full` before
   storage hydration) persists from the V3 QA notes; canvas stays unmounted
   in OFF after settle.
6. **Lab WebGL-native cards (FX-02/03/04/05/07/09/10 previews)** are
   labelled schematics, not mounts of the production canvases (brief §6
   "same architecture" is fully met only for the DOM-native cards
   FX-01/06/08). Mounting ten production mini-canvases is the recorded
   next step if the owner wants full fidelity.
7. **FX-09 integrated drag** remains scoped to the lab prototype; in the
   real journey the restored beat is the facet snap on station selection
   (traverse/inspector), since `/research` intentionally has no canvas
   after the `31d8898` declutter redesign.
