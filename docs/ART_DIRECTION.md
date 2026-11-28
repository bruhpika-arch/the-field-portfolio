# THE FIELD — art direction (visual contract for the redesign)

Owner: Creative Direction. Status: **authoritative**. All implementation agents read
`docs/CONTRACTS.md` and this file before editing. This document supersedes any
conflicting language in `README.md`, `docs/DESIGN_TOKENS.md` and
`docs/SCENE_ARCHITECTURE.md` ("display grotesk", "four concentric radii", "216
radial ticks", "wallpaper contour field", "particle lattice"); those files are
updated by their owners to match this contract.

**Intent:** a monumental, asymmetric measurement instrument in a cold, near-empty
measurement volume — photographed like a museum object, labelled like a gallery
exhibit, inspected like a scientific apparatus.

---

## 0. Locked constraints

**Palette — exact, no additions:**

| Token | Hex | Role in this art direction |
|---|---|---|
| Void | `#0A1013` | Field, background, deepest ceramic shadow |
| Graphite | `#182125` | Raised metal shadow, surface fills, dock tint |
| Frost | `#E6ECEB` | Editorial text, key-lit metal, primary contour |
| Alloy | `#A9B9BC` | Machined metal, annotation, secondary contour |
| Glacier | `#91BEB4` | **Active/selected only** — one probe highlight, one path, focus |
| Interference | `#89849F` | Rare warning/throttle state only |

No neon, no hue-shifting heat maps, no generic linear/radial CSS gradients, no
glassmorphism, no bloom, no lens flare, no fog, no post-processing, no giant glowing
cursor, no random floating particles. No solving a composition problem by adding
another ring, particle, card, border or gradient. Glacier must never be present
simultaneously in more than one focal role per frame.

**Palette derivation:** component CSS uses `var(--…)` tokens and `color-mix()`, never
raw hex. Scene materials import `tokens` from `@/lib/tokens`.

---

## 1. Diagnosis — what is wrong in the baseline, and what replaces it

All eight observations below are visible in `docs/screenshots/baseline/`; each is a decision, not a bug, and must be *removed*, not decorated.

| # | Baseline decision | Why it reads as generic | What must be eliminated / replacement |
|---|---|---|---|
| 1 | **Oversized name** ("Harshith Bhardwaz Kenkari" at ~90 px, two lines, top-left) | Shouts instead of inviting; turns the hero into a résumé header and competes with the object. | Remove giant display type. Name becomes a small gallery label in Instrument Serif, lower-left. |
| 2 | **Flat concentric linework** — dozens of full, evenly spaced circles and a wall of hairline contours | Reads as a 2D HUD overlay or screensaver, not a machined object; no depth, no thickness, no occlusion. | Delete all full circles and full-frame isoline stacks. Replace with partial, offset, thickness-bearing arcs with end caps and one localized contour volume. |
| 3 | **Wallpaper 3D** — ring stack sits behind the copy as flat backdrop | Object has no silhouette, no lighting hierarchy, no reason to be looked at; interface floats on top of it. | Make the apparatus the subject: three-quarter camera, lighting, occlusion, core/probe focal point, 65–75% of frame, copy subordinate. |
| 4 | **Three identical stations** — ParallM, ChemE and thermal all show the same rings with a different label | Pretends to be three instruments while being one; destroys research credibility. | Three genuinely different geometries, axes, colour behaviours and interactions (§5). Shared material set only. |
| 5 | **Card-grid index** — three equal bordered cards with identical headings | Generic SaaS portfolio layout; kills spatial storytelling. | Replace with a single instrument stage: three distinct apparatus previews in space, one shared measurement rail, accessible text list (§4). |
| 6 | **Opaque inspector control panel** — large translucent-black rectangle covering the lower-left third of the scene | Obscures the visualisation; "Expand visualization" admits the scene is not readable. | Replace with a compact instrument dock (≤56 px tall, hairline, low-alpha Graphite) integrated into the scene edge (§6). |
| 7 | **HUD overlap** — index button, station label, "1 Issue" dev badge, bottom rail and scroll hint all collide with content | No reserved bands; text sits over geometry and over other text. | Establish fixed reserved bands (header, rail) and a safe area; no fixed element inside the canvas safe area; dev overlay hidden in final QA captures. |
| 8 | **Weak type** — heavy grotesk, small grey body, uniform tracking, no editorial/technical contrast | Everything looks like dashboard chrome; measurements and descriptions have the same voice. | Three-font system with explicit editorial vs technical roles and a fixed scale (§7). |

Positive rule: **subtraction first.** Before any new element is proposed, remove an
existing one. Complexity is allowed only as *mechanical* detail inside the object
(arc segmentation, tick etching, truss joints), never as scene-wide decoration.

---

## 2. Signature object — the Aperture Assembly

### 2.1 Scale, placement, silhouette

- Object bounding box ≈ **4.6 units wide × 3.0 units tall × 2.2 units deep**; probe
  tip is the optical anchor. On `/` the assembly occupies **65–75% of viewport
  height** and sits with its centre at ≈ 0.58 of frame width and 0.46 of frame
  height. The lower-left quadrant stays clear for the gallery label.
- Silhouette is **asymmetric**: a heavy arc mass upper-left, an open negative-space
  wedge upper-right, a long diagonal gantry running lower-left → upper-right, and a
  compact core slightly below centre. The outline must be recognisable in a still,
  at 50% scale, and in the static fallback.
- **Nothing closes into a full circle.** Every arc and ring segment has visible
  start/end caps and a gap. If an arc accidentally reads complete, shorten it.

### 2.2 Geometry (build order)

1. **Machined gimbal arcs (3, not 4 concentric rings).** Partial `TubeGeometry` /
   extruded arc segments with rectangular cross-section (thickness ≈ 0.10, depth ≈
   0.14) and beveled end caps. A: radius 2.30, sweep 20°→205°, centre offset
   (−0.32, +0.14, −0.22), tilt 9° about X. B: radius 1.88, sweep 105°→330°,
   centre (+0.30, −0.06, +0.16), tilt −14° about Y. C: short radius 2.05, sweep
   265°→350°, centre (−0.10, 0, +0.42), tilt 24° about Z. A and B intersect in
   depth, never merely nest.
2. **Segmented inner rings (3 arcs, not a stack).** Radii 1.12 / 1.30 / 1.46,
   sweeps 40°–70° each, at three different angles and depths. Etched ticks: minor
   every 5°, major every 30° (longer), **maximum ~72 ticks total**, merged into one
   buffer geometry. Numerals are DOM annotation, not 3D text.
3. **Alloy truss / gantry.** 6–8 slender box/cylinder members, unequal lengths,
   connecting arc mounts to the core collar. One dominant diagonal member, two
   tertiary braces, one jointed bracket with visible bolt heads. Not radial spokes;
   not evenly spaced.
4. **Dark ceramic core.** Cylinder/capsule radius ≈ 0.42, length ≈ 0.55, matte,
   slight bevel, recessed collar. It occludes the rear arcs.
5. **Precision probe.** Collar, shaft, conical tip and counterweight, all sharing
   the alloy/ceramic set. Tip offset toward lower-right and aimed into the
   measurement volume. A single small Glacier highlight marks the active tip.
6. **Optical layer.** One dark lens disc (radius ≈ 0.24) with six aperture blades
   in front of the core, subtle specular sweep from the key light; no emissive
   glow, no lens flare.
7. **Suspended frosted measurement planes (2).** Plane P1: 1.6 × 2.4, vertical,
   z ≈ +0.25, tilted 8°; P2: 2.0 × 1.2, horizontal, y ≈ −0.55, tilted −6°. Both
   carry one etched datum line and one corner registration mark each; they are
   *measurement surfaces*, not UI cards.
8. **Localized measurement-volume contour field.** Isolines confined to an
   ellipsoid around the probe tip (radius ≈ 1.6), 12–18 lines max, alpha and
   spacing fading to zero by ~80% radius — never full-frame wallpaper. No free
   particles; at most 24 deterministic sample points inside the volume.

### 2.3 Material and lighting roles

| Element | Metalness | Roughness | Lighting role |
|---|---|---|---|
| Gimbal arcs, truss, probe shaft | 0.80–0.90 | 0.30–0.42 | Brushed alloy; catch key light in short specular breaks, not a continuous shine |
| Ceramic core, counterweight | 0.03–0.08 | 0.80–0.90 | Absorbs light; establishes the dark focal mass |
| Frosted planes | 0.0 | 0.70–0.80 | Diffuse, low alpha (0.12–0.18), no transmission/refraction |
| Optical lens | 0.05–0.12 | 0.10–0.16 | One controlled specular highlight only |
| Etched ticks / contours | unlit lines | — | Alloy at 0.25–0.55 alpha; Glacier only when active |

Lighting: **three lights maximum** — a neutral Frost key from upper-left/front
(~1.4–1.8 intensity, casts the defining specular), a low Graphite fill from the
right (~0.4), and a Glacier rim from behind used **only** on active/selected state.
Ambient at the floor needed to keep Void areas genuinely dark. No shadows so soft
that geometry loses contact; no coloured key light; no bloom or post-processing.

### 2.4 Focal hierarchy and camera

Priority, highest to lowest: **probe tip → ceramic core collar → segmented inner
rings → diagonal gantry → gimbal arcs → contour field.** Achieve this with
luminance, overlap and detail density — never with glow.

Home camera: perspective, fov 36–40°, position ≈ (0.35, 0.25, 7.2), target ≈
(0.18, 0.0, 0), giving a **three-quarter yaw ≈ 14°, pitch ≈ 8°**, zero roll.
Straight-on and top-down views are forbidden for the hero because they flatten the
arcs back into circles. Station cameras may change axis deliberately (§5).

---

## 3. Homepage composition (`/`)

- Apparatus dominant: 65–75% of frame height, three-quarter view, lower-left
  quadrant reserved. Generous negative space upper-right and lower-right; the
  background field is Void with the localized contour volume only.
- **Gallery label, lower-left** (starting at `--field-gutter`, bottom band ≈ 62–72%
  of viewport height, max width 26rem):
  - `HARSHITH BHARDWAZ KENKARI` — Instrument Serif 400, uppercase, **40 px desktop /
    28 px mobile**, line-height 1.05, letter-spacing −0.01em, Frost. Two lines
    maximum. Never larger than the object's core in visual weight.
  - Discipline line — Inter Tight 13 px, uppercase, tracking 0.10em, Alloy:
    `CHEMICAL ENGINEERING / COMPUTATIONAL MODELLING / APPLIED AI`.
  - One CTA only — Inter Tight 15 px, Frost, preceded by a mono index `01`, with a
    1px hairline rule beneath; no filled button block, no second competing CTA in
    the hero.
- **Vertical measurement-scale annotation on one edge** (left edge on desktop to
  stay clear of the fixed Index control; right edge on mobile): 6–9 ticks in IBM
  Plex Mono 10 px, Alloy, hairline leaders, values tied to a real scale
  (`0.00 / 0.25 / 0.50 / 0.75 / 1.00`). Decorative only, never essential.
- **No right-hand information panel.** The old "APERTURE ACTIVE / SUBJECT / MODE /
  INDEX" block is deleted. Status lives in the fixed rail band only.
- Mobile (<720 px): object 55–65% of viewport height, shifted up; label lower-left;
  CTA below label; vertical scale reduced to 6 ticks. All essential words remain
  DOM text. No hover-dependent content.

---

## 4. Research index — an instrument, not a card grid (`/research`)

- Full-bleed stage ≈ 60–70% of viewport height with one shared horizontal
  measurement rail and **three spatially separated apparatus previews**: Evidence
  Trace at left/near, Knowledge Engine centre/raised, Thermal Field right/receded.
  Each preview is a *different piece of geometry* (§5), not a thumbnail or a card.
- Each station carries a thin DOM label positioned at its spatial location with a
  hairline leader: station number (IBM Plex Mono), station name (Inter Tight 13 px
  uppercase), project name (Instrument Serif 22 px). Labels are pointer-inert; the
  station itself is the hit target.
- **Spatial selection:** hover/click a station moves the camera to that station's
  preset and sets `activeStation`; keyboard users select the same station from a
  real text list below the stage. Selection is mirrored in both directions
  (`aria-current`, Glacier marker) and is never hover-only.
- **Accessible text list:** a plain, semantic list of the three projects with
  station number, project title, one-sentence description and a direct link to the
  inspector. No card borders, no equal-height boxes, no grid of panels. This list
  is the complete text equivalent of the stage.
- The scene may be absent (WebGL off / reduced tier) — the list remains complete.

---

## 5. Three distinct station visual languages

Shared rule: same palette and materials, **different geometry, axis, colour
behaviour and interaction**. A screenshot of any two stations must be
unmistakably different with the labels removed.

### 5.1 EVIDENCE TRACE — ParaLLM-PyBaMM

- **Geometry:** 5 offset document planes (rectangular sheets with ruled abstract
  text lines, no fake glyphs) fanned in depth; provenance paths are routed
  polylines connecting evidence nodes → parameter nodes; stage nodes as small
  machined discs. Viewed at near-profile three-quarter, looking down ≈ 12°.
- **Colour behaviour:** path nodes are Alloy by default, Frost for the inspected
  stage, Glacier **only** for the currently selected evidence→parameter path;
  Interference only for a documented warning state (e.g. "no experimental
  validation is claimed").
- **Interaction:** selecting one of the documented stages (literature → extraction
  → parameter representation → validation → integration) highlights its path,
  brings its document forward and updates DOM text. Multiple nodes, directed
  paths, planar layout.

### 5.2 KNOWLEDGE ENGINE — ChemE-LLM

- **Geometry:** four separated horizontal strata (ingestion / parsing /
  knowledge base / fine-tuning+RAG) stacked in y with visible gaps; a faceted
  model core (polyhedral, not a sphere) at the centre; retrieval paths branch
  from a query node up through the strata into the core. Viewed top-down oblique
  ≈ 20° so layer separation is the dominant read.
- **Colour behaviour:** strata differ by Graphite→Alloy tonal steps, not by hue;
  the active retrieval path is Glacier, all other paths are Alloy at ≤0.25 alpha.
  No contour lines, no document planes.
- **Interaction:** hovering a stratum reveals its DOM name; selecting it animates
  a single retrieval path to the core and updates the reading panel. Vertical,
  layered, branching layout.

### 5.3 THERMAL FIELD — battery thermal modelling

- **Geometry:** an 8 mm pouch-cell cross-section slab with visible material
  strata (separator / electrode layers as thin parallel plates), scientific
  isotherm contours confined to the slab faces and its near field. Viewed as a
  macro side elevation tilted ≈ 6° — the only station with a true cross-section.
- **Colour behaviour:** contour steps run Frost → Alloy → Graphite by value,
  Glacier only for the selected documented value, Interference only on a throttle
  warning marker. **No rainbow heat map, no emissive field.**
- **Interaction:** selecting a documented metric or time step re-spaces the
  contours within the committed dataset only. Where no data was supplied, show
  the DOM state `Data unavailable` — never a decorative substitute plot. No
  document planes, no branching paths.

---

## 6. Inspector (`/research/[slug]`)

- **Split:** 58% scene / 42% reading side at desktop ≥1100 px. The split is a
  layout boundary, not a panel over the scene. Tablet keeps the ratio or stacks at
  ≤900 px; mobile stacks scene (≈46vh) above reading text.
- **Scene side — compact instrument dock:** a single hairline toolbar pinned to
  the bottom-left of the scene safe area. Height ≤56 px, width ≤60% of scene,
  background `color-mix(--graphite, transparent ~70%)`, 1px `--field-line` border,
  no drop shadow, no blurred backdrop. It contains only: station id, current
  stage label, one expand control. It never covers the probe/core or a station's
  centre of interest. Tabs, navigation and all prose live on the reading side.
- **Reading side — editorial:** station number (mono), project title (Instrument
  Serif 32 px), summary (Inter Tight 15 px), tabs Overview / Method / Evidence /
  Results / Artifacts, provenance caveats in full DOM text, and prev / index /
  next controls at the foot. Text is left-aligned with a consistent measure (~62ch).
- **Fixed HUD:** header and lower rail occupy reserved bands outside
  `<main>`; the canvas safe area is `100vh − header − rail − gutters`. No Index
  button, status badge, station chip, reticle label or scroll hint may sit inside
  the canvas safe area or overlap reading text. On mobile the rail stacks; controls
  stay ≥44 px and never overlay the scene or the first line of a paragraph.

---

## 7. Typography system

Self-hosted files in `public/fonts/`; `@font-face` with `font-display: swap`, no
runtime font service. Map the CSS variables accordingly (the Interface agent
updates `docs/DESIGN_TOKENS.md` to match):

| Variable | Family / files | Role |
|---|---|---|
| `--font-display` | Instrument Serif `normal-400`, `italic-400` | Editorial display and gallery labels |
| `--font-interface` | Inter Tight `normal-400/500/600` | Interface and body copy |
| `--font-instrument` | IBM Plex Mono `normal-400/500` | Measurements, labels, IDs, statuses |

Type scale (desktop px / mobile px):

| Use | Font | Size | Rules |
|---|---|---|---|
| Section masthead | Instrument Serif | 56 / 36 | Uppercase, tracking −0.015em, line-height 1.02 |
| Project / station title | Instrument Serif | 32 / 24 | Sentence case, line-height 1.1 |
| Home gallery name | Instrument Serif | 40 / 28 | Uppercase, **restrained**, never hero-sized |
| Pull / caption (italic) | Instrument Serif italic | 24 / 20 | Editorial emphasis only, never labels |
| Body / summary | Inter Tight 400 | 15 / 15 | Line-height 1.55, max 62ch, Frost |
| UI label / tab | Inter Tight 500 | 13 / 13 | Uppercase, tracking 0.08em, Alloy; active Frost |
| Micro annotation | Inter Tight 400 | 12 / 12 | Alloy, hairline-separated |
| Measurement / ID | IBM Plex Mono 400 | 11 / 11 | Uppercase, tracking 0.13em, tabular numerals |
| Scale tick / index | IBM Plex Mono 500 | 10 / 10 | Alloy; Glacier only when active |

**Contrast rule:** editorial voice = Instrument Serif, sentence or uppercase case,
tight tracking, generous leading, no hairline box. Technical voice = IBM Plex Mono,
uppercase, wide tracking, numbered, aligned to a hairline. Never set a paragraph
in mono, never set a measurement in serif, never apply wide tracking to serif.

---

## 8. Motion grammar

GSAP animates camera/scene only; anime.js animates interface only; never the same
property. Every move is **guided, purposeful, damped and reversible**.

| Beat | Trigger | Move (from → to) | Duration / ease |
|---|---|---|---|
| Intro | first load, full motion only | camera z 8.4→7.2, target (−0.10,0.10,0)→(0.18,0,0) | 1600 ms `power2.inOut`, once, no loop |
| Probe detail | probe focus / scroll zone 2 | camera → (0.55,0.12,4.6), fov 38→32, probe tip near centre-right | 1100 ms, then dwell |
| Pullback | scroll zone 3 / returning | camera → (−0.20,0.35,8.2), assembly scale 1.0→0.92 | 1400 ms |
| Station transition | index/inspector station change | single camera move to station preset; station opacity crossfade 400 ms | 900 ms `power2.inOut`, direction follows prev/next |

- Scroll zones are quantised with **hysteresis ±0.03** and a ≥180 ms lockout between
  retargets, so a jittering threshold cannot oscillate the camera; reversing scroll
  reverses the move. Tween `overwrite: "auto"`, no spring overshoot.
- No constant spinning, no auto-orbit, no random parallax. Pointer parallax (full
  motion, fine pointer only) is bounded to ±2° with damping factor ≤0.1 and is
  disabled on touch. Contours and particles never drift continuously; they change
  only during a defined transition.
- **Reduced motion** (`prefers-reduced-motion` or `data-motion="reduced"`): settle
  instantly at `sceneConfig.reducedMotionDuration` (≤120 ms), no parallax, no
  calibration flourish. Final framing is identical to full-motion framing — the
  still screenshot must carry the same composition and hierarchy.
- Nothing essential is conveyed only by motion; every state also exists as DOM text.

---

## 9. Acceptance checklist — C01–C20

QA: report `PASS` / `FAIL` per row with screenshot evidence (desktop 1440×900, mobile
390×844) or console output. These 20 items derive from the redesign brief; map them 1:1
to the brief's numbered criteria and flag any mismatch to the manager.

| # | Criterion | PASS if… | FAIL if… |
|---|---|---|---|
| C01 | Palette fidelity | Only the six specified colours (plus `color-mix` derivatives) appear; Glacier marks active state only | Any new hue, neon, or Glacier used decoratively |
| C02 | Anti-patterns absent | No generic gradients, glassmorphism, bloom, glowing cursor, floating particles, wallpaper rings or extra cards | Any baseline anti-pattern is still visible or a new one is added |
| C03 | Engineered object in still | The Assembly reads as a machined apparatus at a glance in `final/desktop-home.png` | It reads as a flat circle stack, screensaver or abstract logo |
| C04 | Asymmetry / partial arcs | Three offset arcs with visible gaps and end caps; open negative-space wedge upper-right | Any full circle or evenly nested ring is visible |
| C05 | Material and lighting hierarchy | Alloy specular breaks, matte dark core, two frosted planes, one probe highlight; three-light setup | Flat unlit linework, uniform shine, or glow standing in for lighting |
| C06 | Homepage dominance | Apparatus occupies ~65–75% of frame height, centred right, lower-left clear | Object is wallpaper, too small, or collides with the label |
| C07 | Gallery label | Name in restrained Instrument Serif lower-left, discipline line, one CTA | Name is oversized, more than one hero CTA, or serif replaced by grotesk |
| C08 | No right panel / negative space | No information panel on the right; upper-right and lower-right predominantly Void | Old metadata block or any opaque right-hand panel remains |
| C09 | Measurement annotation | One vertical mono scale on a single edge, hairline ticks, non-essential | Scale duplicated on both edges, oversized, or overlapping content |
| C10 | Three distinct stations | Evidence = documents/paths, Knowledge = strata/core, Thermal = cross-section/contours; screenshots visibly differ | Two stations share the same dominant geometry or camera |
| C11 | Station colour / interaction | Each station has its documented colour behaviour and selection response; DOM text mirrors it | Identical hover/selection behaviour or a decorative heat map |
| C12 | Research index instrument | Three spatially placed previews on one rail; no card grid | Three equal bordered cards or thumbnails remain |
| C13 | Accessible spatial selection | Keyboard selects stations from the text list; scene and list stay in sync; WebGL-off path complete | Stations are pointer-only or content missing without canvas |
| C14 | Inspector split and dock | 58/42 split; dock ≤56 px, low-alpha, integrated; no opaque rectangle over scene | Dock covers the object; tabs/prose overlay the canvas; split not 58/42 |
| C15 | Fixed HUD isolation | Header/rail in reserved bands; no overlay inside canvas safe area or on reading text | Index, badge, chip or hint overlaps scene or paragraph text |
| C16 | Fonts and scale | Three self-hosted families loaded with correct `@font-face`; scale matches §7 | Runtime font service, wrong family mapping, or ad-hoc sizes |
| C17 | Editorial vs technical voice | Serif editorial blocks and mono annotations are clearly distinct and consistently tracked | Mono paragraphs, serif measurements, or uniform UI tracking |
| C18 | Guided choreography | Intro → probe detail → pullback → station transition are observable, purposeful and reversible | Constant spin, random parallax, or camera moves with no trigger |
| C19 | Motion safety | No jitter at thresholds; reduced motion settles instantly at the same final framing | Oscillation at zone boundaries or a different reduced-motion composition |
| C20 | Integrity and robustness | All critical facts are DOM text; no fabricated data; `Data unavailable` where data is absent; all seven routes load directly; no private identifiers | Facts live only in canvas, decorative plots, broken direct routes, or leaked identifiers |

**Final verdict rule:** any `FAIL` on C01, C03, C06, C10, C12, C14, C17 or C20 blocks
delivery. Other failures require a named corrective note and re-capture before the
manager signs off.
