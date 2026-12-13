# THE FIELD — TODO

Owner: Portfolio Manager. Last updated: 2026-12-13. Milestones and gates are
defined in `docs/ROADMAP.md`; execution history is in
`docs/EXECUTION_PLAN.md`.

## Completed milestones

- [x] **V2 — visual foundation.** QA-passed `main` baseline (art direction,
      living scene, stations, inspector, QA C01–C20 PASS).
- [x] **V3 — motion experience layer (FX-01–FX-10).** Final QA verdict PASS
      (`docs/QA_REPORT.md`); V05 remains a documented non-blocking FAIL and
      hardware-GPU 60 fps remains NOT MEASURED — neither is silently closed.

## V4 — Multi-experience portfolio: APPROVED, in progress

**Status: APPROVED by owner 2026-12-13 ("v4 is approved do that too").**
Orchestration and the routing decision are recorded in
`docs/ORCHESTRATION_V4.md`. Implementation proceeds on
`feat/v4-multi-experience-and-motion-revalidation`; items below are ticked
as each slice lands and is verified.

### A. Gates (all required before implementation)

- [x] V2 visual foundation completed and approved.
- [x] V3 motion experience layer completed and approved.
- [x] Shared portfolio content architecture reviewed (2026-12-13: `src/data/profile.ts` extraction + inventory in `docs/ORCHESTRATION_V4.md`).
- [ ] V4 design/research phase presented and approved by the owner.
- [x] Explicit owner instruction to begin V4 implementation (2026-12-13).

### B. Design and research phase (pre-implementation)

- [ ] Research distinctive portfolio art directions; build a moodboard for
      each of the four experiences (THE FIELD, THE EDITORIAL, THE TERMINAL,
      THE LAB).
- [ ] Build visual prototypes for the experience selector (original concept —
      portals / instrument / zones / gallery — not four conventional cards),
      including hover/pointer preview, short animated introduction, selection
      transition, and keyboard/touch behaviour. Prototype the specified
      choreography before approval: Sequence A arrival (≈4–6 s, skippable,
      content accessible immediately), Sequence B hover (spring-damped
      approach, light sweep, others recede; tap preview on mobile),
      Sequence C selection (camera move, recede, expand, clip-path/mask
      reveal, cancel/skip, history-safe). The owner moodboard is a
      composition guide, not a pixel-perfect spec.
- [ ] Prototype each experience's animation system for approval (Editorial
      masked typographic/image reveals; Terminal boot/typing/computational
      visuals; Lab specimen arrival/data drawing/specimen inspection) and
      the 0.8–1.8 s switching transition; obtain visual approval of
      prototypes before building all four experiences.
- [ ] Define navigation and routing behaviour, including the relocation
      question for the current `/` THE FIELD home and preservation of direct
      URLs for `/research`, `/research/[slug]`, `/profile`, `/contact` and
      `/motion-lab` (see `docs/ROADMAP.md` §5 and `docs/CONTRACTS.md` V4
      reservation). Record the decision before any route changes.
- [ ] Present screenshots/prototypes for owner approval; do not implement all
      four experiences without design approval.

### C. Shared content architecture review

- [ ] Audit the current shared data modules (`src/data/site.ts`,
      `projects.ts`, `parallm.ts`, `cheme.ts`, `thermal.ts`) against the
      required inventory: identity, biography, education, research interests,
      research experience, internships, projects, technical skills,
      publications (verified only), CV, contact details, GitHub/LinkedIn,
      repositories, demonstrations.
- [ ] Fill gaps only from verified owner sources per `docs/RESEARCH_DATA.md`;
      invent nothing (no metrics, publications, credentials or results).
- [ ] Confirm the content layer stays presentation-independent so one
      correction propagates to every experience; remove any content duplicated
      inside presentation components.
- [ ] Agree how each experience consumes the shared layer (contracts in
      `docs/CONTRACTS.md`) before parallel experience development.

### D. Implementation (only after section A is fully complete)

- [x] Experience selector at the root route, introducing Harshith Bhardwaz
      Kenkari (Chemical Engineering / Computational Modelling / Applied AI)
      with "Choose how you want to explore." Four spatial portals/zones (not
      conventional cards), each with its own miniature animated environment,
      title, concise description, hover/selection responses and clear entry
      interaction; selector functional without WebGL; Sequences A–C per
      `docs/ROADMAP.md` §3A.
- [x] THE FIELD experience — reuse the approved V2/V3 implementation (do not
      rebuild unnecessarily; re-homed per the routing decision), consuming
      the shared content layer. Preserve flythrough, liquid cursor, momentum,
      particle disintegration and spatial station transitions.
- [x] THE EDITORIAL experience — independent premium editorial art direction
      plus animation system per `docs/ROADMAP.md` §3B (masked typographic
      arrival, clipped image reveals with parallax, scroll storytelling,
      publication-style project case-study expansion). Not a generic
      minimalist template.
- [x] THE TERMINAL experience — per §3B: restrained boot, interruptible
      typing/line output, assembling computational visuals, and genuine
      working commands (helpful response for unknown commands, direct-control
      alternatives for non-command-line visitors); no fake functionality.
- [x] THE LAB experience — per §3B: specimen arrival with measurement
      guides/labels, progressive data visualisation on real datasets with
      precise hover values, drag-rotate/exploded-view/reassemble specimen
      inspection, progressive research diagrams. No fabricated values or
      simulation outcomes; illustrative animations explicitly labelled.
- [x] Persistent "SWITCH EXPERIENCE" control implementing the specified
      0.8–1.8 s transition (safe-state pause → recede → transition layer →
      selector with current experience indicated → destination opens),
      without full application reload, preserving place, browser navigation
      and direct links; preference remembered without preventing change and
      without forcing repeat intro animations.
- [x] Lazy loading / route-level code splitting so only the selected
      experience's environment loads; separate content, presentation and
      animation logic throughout (no duplicated shared data in any agent's
      owned files).

### E. Integration and QA

- [x] Verify all `docs/ROADMAP.md` §10 acceptance criteria: (branch build; see `docs/V4_QA_REPORT.md` for the evidence table and stated limitations) selector root,
      four distinct identities, one accurate content source, consistent
      projects/research, switching, direct URLs, browser history, visitor
      preferences, desktop + mobile polish.
- [ ] Accessibility pass per experience: keyboard/touch navigation, visible
      focus, text alternatives for visualisations, reduced-motion parity,
      fully usable without WebGL.
- [ ] Performance pass: confirm non-selected experiences load no code/assets;
      selector is not a bottleneck; `npm run check` green.
- [x] Scientific-integrity re-check: no fabricated metrics, publications,
      credentials or results in any experience.
- [ ] Visual proof by screen recordings of the actual running application
      (static screenshots are not accepted as interaction proof):
      (1) selector entrance, (2) hover on each portal, (3) entering each
      experience, (4) Editorial typography/image choreography,
      (5) Terminal initialisation + commands, (6) Lab animated
      visualisations, (7) experience switching, (8) mobile selector.
