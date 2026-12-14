# THE FIELD — V5 creative direction

Date: 2026-12
Scope: landing page (`/`), selector swarm, Aperture Assembly material and
composition. Other routes keep their V4 architecture.

## The problem with V4

The V4 landing was a masthead above four equal portal cards. It was functional
and honest, but the composition was a common one: big serif name, small
uppercase labels, four bordered cards in a row, each with a miniature CSS
scene. Nothing on the page behaved like an instrument, and the Aperture
Assembly — the site's actual signature object — appeared only after clicking
through. On a phone the cards became a long stack, so the first screen was a
name and the beginning of a card.

That is the "AI-generated portfolio" read: a correct layout, a polite palette,
and decoration that does not participate in the information.

## Three directions considered

### A. Monumental central instrument

One enormous aperture, centred, with the name set small beneath it and the four
worlds as a peripheral rail.

- Originality: high as an image, low as an information structure. A centred
  ring with a name under it is a familiar landing shape.
- Hierarchy: the object wins, but the four worlds become footnotes.
- Depth: one plane. The object can be beautiful but the page has no inside.
- Readability: good for the title, poor for the index.
- Responsiveness: a centred instrument crops badly at 390 px unless scaled
  down, at which point it stops being monumental.
- Identity: duplicates the FIELD hero. The FIELD already opens with the
  aperture; repeating it on the selector spends the signature twice.

Rejected: strong poster, weak index.

### B. Asymmetric editorial instrument (chosen)

A title page on the left: oversized serif name, discipline, invitation, and a
typographic ledger of the four worlds. On the right, a large drawn aperture
plate whose bands index the same four worlds and whose readout previews the
hovered or focused entry. The plate is an instrument, not a second WebGL scene.

- Originality: the index is the artwork. The aperture is used as a way of
  navigating, not as a background.
- Hierarchy: name first, instrument second, four rows third, direct access
  last. Each level is a different type size, weight and colour role.
- Depth: layered without 3D cost — datum lines, ticks, a slow sweep, a probe
  with contour rings, band offsets, and a bounded pointer tilt (2.4°) that is
  disabled on touch and reduced motion.
- Readability: the four worlds are real links with large type and generous
  rows; the plate never covers them.
- Responsiveness: identity → index → instrument on small screens. The plate is
  square and can shrink to 100 % width without losing its legibility.
- Identity: shares the FIELD's instrument language (partial bands, Glacier
  only for the active element) without repeating the FIELD hero.

Chosen. One element is borrowed from C (the plate responds spatially to the
pointer) and one from A (the plate is large and dominant inside its column).

### C. Deep spatial research environment

A WebGL selector where the camera flies between four spatial portals.

- Originality: high in ambition, low in payoff. It is the FIELD again with
  four stops.
- Hierarchy: the environment competes with the choice; the most important
  content becomes a HUD over a scene.
- Depth: real, but costs a canvas, a camera rig and a scene while the FIELD
  already owns the WebGL signature.
- Readability: worst of the three, especially on mobile.
- Responsiveness: expensive at the low tier; the selector would need the
  whole scene budget before the visitor has chosen anything.
- Identity: risks making the selector feel like a demo level rather than an
  entry point.

Rejected: the most complex, and complexity here removes access rather than
adding meaning.

## What was implemented

- `ExperienceSelector` is now a two-column cover: identity + four-row index on
  the left, instrument plate + readout on the right.
- `ApertureIndex` is a pure SVG instrument: four unequal partial bands, a
  graduated outer tick ring, datum registration, a slow calibration sweep, a
  probe with three contour rings, and a six-blade lens that carries the active
  world's number and name.
- The six-agent selector swarm now builds the title page's real elements
  (title lines, discipline, invitation, intro, instrument, readout, index head
  and four rows) on one GSAP timeline, with skip, replay, reduced/off and
  session gating preserved. It remains aria-hidden and pointer-inert.
- The active band takes the Glacier accent; everything else stays Alloy /
  Frost / Graphite. No new hue, no glow, no gradient outside the palette.

## Aperture Assembly elevation

The V4 hero read as thin wire arcs because there was no environment for the
metal to reflect and metalness had been capped at 0.45 to keep it from going
black. V5 addresses the cause, not the symptom:

- A memoised procedural environment: four palette emitters (Frost key, Glacier
  side strip, Frost back rim, Alloy floor bounce) baked once into a 64 px cube
  map with `frames={1}`. No external HDRI, no extra scene light, no per-frame
  cost.
- Hero-owned material clones: Alloy 0.86 metalness / 0.30 roughness, Alloy Dark
  0.78 / 0.38, Probe 0.94 / 0.17, Ceramic 0.04 / 0.88, Glacier 0.55 / 0.22, with
  explicit `envMapIntensity` per surface. Station materials are untouched.
- A stepped bezel and six bolt heads around the optical face, so the hub reads
  as a machined housing rather than a single disc.
- The hero camera sits closer (z 7.05) and right of the object centre.

Measured effect on the same frame: mean luminance +7.2 %, bright-pixel share
+11 %. Details and limits in `docs/V5_QA_REPORT.md`.
