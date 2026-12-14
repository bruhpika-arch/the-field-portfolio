# THE TERMINAL — V2 creative direction

Date: 2026-12
Route: `/terminal`. Palette and type system are the site's six tokens and
three loaded families (Bodoni Moda display, Inter Tight interface, IBM Plex
Mono instrument). No new hues, no neon, no scanlines.

## Three directions considered

### A. Full spatial WebGL terminal

The prompt floats over a 3D environment; commands fly the camera between
spatial portals (research field, aperture assembly, station apparatuses).

- Originality: high spectacle, but it is THE FIELD again with a prompt.
- Hierarchy: the environment competes with the choice being made.
- Cost: a second camera/scene architecture, a canvas before the visitor has
  chosen anything, and the weakest mobile story of the three.
- Identity: duplicates the FIELD signature instead of extending the terminal.

Rejected: most complex, and it spends the site's one WebGL signature twice.

### B. Instrument workbench (chosen)

One page, two instruments: a command console on the left and a live stage on
the right. Commands mount real, existing instruments into the stage —
the research index, `EvidenceNetwork`, `KnowledgeEngine`,
`ThermalEnvironment`, and the drawn `ApertureIndex` plate — while the text
log always prints a matching record, so the stage is never the only source
of information.

- Originality: the workstation is the artwork; commands have visible,
  inspectable consequences inside the same route.
- Hierarchy: masthead → console/stage pair → command deck → routes.
- Depth: layered panels, a measurement grid, registration corners — no 3D cost.
- Readability: every stage also exists as text in the log and as a real route.
- Responsiveness: columns stack at 1080 px; stage below console at 720 px.
- Identity: reuses FIELD instruments without rebuilding their architecture.

Chosen. It borrows one idea from A (spatial response: the aperture plate's
bounded pointer tilt and live angle/radius readout in inspect mode) and the
blueprint-to-reality reveal from the site's existing assembly language.

### C. Editorial logbook

A typographic record with inline figures; commands append chapters.

- Rejected: `visualize`/`inspect` need a persistent spatial surface, and the
  result would duplicate THE EDITORIAL experience.

## The chosen system

**Boot.** Seven labelled stages (Void, Environment, FIELD System, Operator
Record, Research Archive, Navigation, Handover) in ~1.9 s, skippable by
button, typing, Enter or Esc. Values are read live: viewport, DPR, pointer
type, motion state, cores, WebGL availability, and the real operator/station
records. Nothing simulates a network load.

**Stage states** (URL-backed, so every view is a history entry and a link):
`idle` (plate + quick entries), `?view=research` (station index),
`?view=<slug>` (station instrument + record + local controls — ChemE momentum,
thermal assembled/exploded), `?view=aperture` (plate assembled group by group),
`?view=inspect` (pointer θ/r readout, plate tilt, part list). `exit` goes back
through history; from idle it opens the experience selector.

**Command language** lives in `terminal-commands.ts` (pure module): canonical
verbs with aliases, argument candidates, completion (canonical names for
verbs so `op` is not ambiguous with the `operator` alias), Levenshtein
suggestions for unknown input, and station resolution by index, alias, slug
or title fragment. Only site actions execute — there is no shell.

**Surfaces.** `theme night|contrast` switches border/ink contrast within the
same palette and persists. Motion follows the global preference: REDUCED/OFF
show the full boot instantly and disable animations; OFF mounts no canvas
anywhere (the terminal never had one).

**Touch.** Command chips execute directly; a suggestion strip mirrors Tab
completion; stage controls are 36–44 px targets; the input stays 16 px.

## Plate geometry correction (found during reuse)

Reusing `ApertureIndex` in the stage exposed a latent V5 defect: band and
tick paths are generated around the origin but were never translated to the
plate centre, so in the landing sequence they painted from the SVG corner —
visible as the large arc sweeping behind the title, absorbed by the panel's
open space. The stage's clipped body made the fault obvious. Fixed at the
source (`translate(CENTRE CENTRE) rotate(...) translate(dx dy)` per band,
ticks centred likewise); both routes now render the intended machined plate.
Measured after the fix: all four bands and the tick ring sit inside the plate
box (tick ring inset 19 px at 560 px display; 12 px at mobile 358 px), no
horizontal overflow on either route. Landing screenshots were retaken.

## Ownership

One implementer (manager) with a read-only exploration subagent for the
instrument reuse map. Files were disjoint by construction:

- `terminal-commands.ts` — language only (no React, no DOM).
- `TerminalStage.tsx` — stage views and instrument mounting.
- `TerminalExperience.tsx` — boot, parsing dispatch, history, URL sync.
- `terminal.module.css` — workstation language.
- `ApertureIndex.tsx` — two-line centring fix shared with the landing.
