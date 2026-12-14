# THE FIELD — V5 visual audit

Date: 2026-12
Audited: the deployed V4 site (`https://the-field-portfolio.vercel.app`) and the
`feat/swarm-build` source. Screenshots in `docs/screenshots/audit-v5/`.

Method: Chromium driven by Playwright at 1440×900, 834×1112 and 390×844, with
real page loads, scroll positions, hover, click, keyboard Tab, reduced-motion
emulation and a WebGL-disabled context. WebGL in this environment is
SwiftShader (software), so frame-rate observations are not hardware claims.

## Routes and states inspected

| Route | Desktop | Tablet | Mobile | Errors |
| --- | --- | --- | --- | --- |
| `/` | yes | yes | yes | 0 console errors |
| `/field` | yes (0/18/38/58/78 % scroll) | – | yes | 0 console errors |
| `/research` | yes | – | yes (no horizontal overflow) | 0 |
| `/research/parallm-pybamm` | yes | – | – | 0 |
| `/research/cheme-llm` | yes | – | yes (5 stage tabs) | 0 |
| `/research/battery-thermal` | yes (explode, scroll to end) | – | – | 0 |
| `/editorial` | yes | – | yes | 0 |
| `/terminal` | yes | – | – | 0 |
| `/lab` | yes | – | – | 0 |
| `/profile` | yes | – | – | 0 |
| `/field`, WebGL disabled | fallback SVG present, no canvas | – | – | 0 |
| `/` and `/field`, reduced motion | canvas remains (static), no construction | – | – | 0 |
| `/`, motion OFF | no construction, replay reports “Swarm off” | – | – | 0 |

One navigation timeout occurred while two WebGL pages were being driven in the
same browser process. A direct `curl` of the same page returned 200 in 0.3 s,
and the page loaded in 1.5 s when tested alone, so this is recorded as harness
resource contention, not a site failure.

## Strengths

- A real, disciplined six-token palette (void, graphite, frost, alloy, glacier,
  interference) used consistently in CSS and in the 3D materials.
- Typography has a genuine point of view: a high-contrast display serif for
  names and station titles, a technical mono for labels, and an interface face
  for reading copy. The editorial route proves the system can carry a print
  composition.
- The three station inspectors are actually different instruments: a provenance
  graph with source planes, a layered knowledge engine with a faceted core, and
  a thermal cross-section with material and metric controls and a documented
  chart. They are not three recolours of one template.
- Data honesty is unusually good: illustrative geometry is labelled, unavailable
  series say so, console output is labelled as documented example output, and
  no invented measurement is presented as experimental.
- Motion has a single canonical guard, reduced motion is respected, and OFF
  never mounts WebGL. The WebGL-disabled context renders the static apparatus
  fallback rather than a hole.
- Keyboard access in the reading shell is solid: visible 2 px Glacier outlines
  on every tab stop, a working skip link, and a focus-trapped index dialog.

## Weaknesses

### Landing (`/`)

- The V4 landing is four equal cards under a masthead. The composition uses
  roughly the top half of a 1440×900 viewport; the lower half is empty. At
  390×844 the document is 2046 px tall and the first screen is a name plus the
  start of one card.
- The Aperture Assembly, the site's signature object, is absent from the entry
  point. Each card instead has a small CSS vignette, so the selector reads as a
  generic product grid.
- Every card repeats the same anatomy (index, vignette, title, short label,
  description, “Enter ↗”), which flattens the four experiences into equal
  weight.

### FIELD (`/field`)

- At rest the assembly reads as thin wire arcs on near-black. The gimbal bands
  are wide in geometry but low in contrast; there is little light response to
  describe mass or material.
- The scroll story has long empty stretches. At 58 % and 78 % the viewport is
  mostly void with small station apparatus far away; the interesting close pass
  is concentrated near 14–30 %.
- On mobile the assembly is scaled to 0.62 and the label block takes most of
  the lower screen, leaving a small object in a large dark field.
- The aperture hit surface is pointer-only. Keyboard and screen-reader users
  get the SR-only phase anchors and the traverse links, but cannot inspect the
  instrument itself.

### Research index and stations

- The research index is a strong typographic list, but the three preview
  thumbnails are generic mini-SVGs and do not foreshadow how different the
  instruments are.
- The inspector shell (58/42 split, dock, tabs) is identical across stations;
  only the centre instrument changes. On a large stage the instruments are
  thin-stroked and low contrast, with a lot of unused dark area around them.
- On mobile the stage becomes a 46 vh scene band above the instrument; the
  diagram is 366×144 px, so its labels are close to unreadable without zoom.
- The thermal station's dock has more controls than the others and hides the
  stage label to make room. It works, but the hierarchy inside the dock is not
  obvious.

### Other routes

- Editorial is the most resolved composition of the set, but its fixed bottom
  rail is a global HUD on a reading page; it is visually quiet but always
  present.
- Terminal is custom and usable; Lab and Profile are conventional document
  layouts, which is appropriate but not distinctive.

## Generic AI-generated patterns

- Equal-weight card grids with the same internal anatomy on the landing.
- Repeated uppercase eyebrow + big serif title + muted paragraph, everywhere.
- The same fade-up/clip reveal used for every block, so nothing has a unique
  entrance.
- “Enter ↗” on every card, “Last visited” badges, and four mini decorative
  scenes that do not carry information.
- Cursor-swarm agents with generic role labels (ARCHITECT, TYPOGRAPHER,
  NAVIGATOR) drawing boxes around content. The metaphor is good; the execution
  was decoration around already-finished cards.
- Large empty hero space with a 3D object as background rather than as
  composition.

## Broken or incomplete interactions

- The FIELD aperture has no keyboard activation path.
- The selector's first tap on touch devices was a preview state in V4; the
  second tap entered. That is a hidden mode in an interface with only four
  destinations.
- No real horizontal overflow was found on any tested mobile route.

## Opportunities

1. Turn the landing into an instrument: make the aperture the navigation
   plate, with the four worlds indexed as bands and rows.
2. Give the Aperture Assembly a controlled environment response (procedural
   light formers, no external HDRI), vary roughness/metalness by part, and
   compose the hero camera for the object's silhouette rather than centring a
   wireframe.
3. Retime the FIELD scroll path so the close pass and station framing follow
   the content, not the other way around.
4. Let the selector swarm assemble real elements on a shared timeline, always
   leaving every link usable, and honour skip/replay/reduced/off.
5. Differentiate station staging while keeping one shell: the instrument
   should own more of the stage, and the dock should read as one control group.
6. Keep the editorial identity but stop repeating it on every route; the FIELD
   should feel like an instrument, not a magazine with a 3D background.

## What this audit does not claim

- No hardware-GPU performance measurement was made.
- No screen-reader session was run; accessibility findings are from the DOM,
  the accessibility-relevant attributes and keyboard testing.
- Real-device touch testing was not performed; touch behaviour was emulated.
