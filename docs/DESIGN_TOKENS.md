# THE FIELD — design tokens & interface system

Owner: Interface / Design Engineer. Source of truth for colour is
`src/lib/tokens.ts`; the same values are mirrored as CSS custom properties in
`src/app/globals.css`. This document describes how the interface layer uses
them under the authoritative art direction in `docs/ART_DIRECTION.md`.

## Art direction

A cold, near-empty measurement volume. The Aperture Assembly is the subject;
interface chrome is quiet, aligned and subordinate. Void and Graphite dominate,
Frost carries editorial text, Alloy carries annotation, Glacier marks **active /
selected state only**, and Interference is reserved for rare warning states.
No gradients, glassmorphism, bloom, glow, hover-only content or opaque panels
over the scene. Subtraction first: remove before adding.

## Palette

| Token | CSS variable | Hex | Role |
|---|---|---|---|
| Void | `--void` | `#0A1013` | Field, page background |
| Graphite | `--graphite` | `#182125` | Raised surface, section separation |
| Frost | `--frost` | `#E6ECEB` | Editorial text, primary controls |
| Alloy | `--alloy` | `#A9B9BC` | Annotations, labels, secondary text |
| Glacier | `--glacier` | `#91BEB4` | Active / selected signals, focus ring |
| Interference | `--interference` | `#89849F` | Rare warning tone (`--field-warning`) |

Derived variables (computed from the palette with `color-mix`, never raw hex in
components): `--field-line`, `--field-line-strong`, `--field-ink-muted`,
`--field-ink-faint`, `--field-surface`, `--field-glacier-wash`.

## Typography

Three self-hosted families, declared with `@font-face` in `globals.css`
(`font-display: swap`, no runtime font service):

| Variable | Family / files | Role | Fallback stack |
|---|---|---|---|
| `--font-display` | Instrument Serif `normal-400`, `italic-400` | Editorial display, gallery labels, mastheads | Iowan Old Style / Palatino / Georgia / serif |
| `--font-interface` | Inter Tight `normal-400.woff2` declared as variable weight `100 900` | Body copy, UI labels, controls | Helvetica Neue / Arial / system-ui |
| `--font-instrument` | IBM Plex Mono `normal-400`, `normal-500` | Measurements, IDs, indices, statuses | ui-monospace / Menlo / Consolas |

Type scale (desktop / mobile px):

| Use | Font | Size | Rules |
|---|---|---|---|
| Section masthead | Instrument Serif | 56 / 36 | Uppercase, tracking −0.015em, line-height 1.02, weight 400 |
| Project / station / record title | Instrument Serif | 32 / 24 | Sentence case, line-height 1.1, weight 400 |
| Home gallery name | Instrument Serif | 40 / 28 | Uppercase, two lines, tracking −0.01em, line-height 1.05 |
| Pull / caption (italic) | Instrument Serif italic | 24 / 20 | Editorial emphasis only, never labels |
| Body / summary | Inter Tight 400 | 15 / 15 | Line-height 1.55, max 62ch, Frost |
| UI label / tab / control | Inter Tight 500 | 13 / 13 | Uppercase, tracking 0.08em, Alloy; active Frost |
| Measurement / ID / scale | IBM Plex Mono 400 | 11 / 11 | Uppercase, tracking 0.13em, tabular numerals |

**Contrast rule:** paragraphs are Inter Tight or Instrument Serif; measurements
are mono. Never set a paragraph in mono, a measurement in serif, or wide
tracking on serif. Utility classes: `.field-display`, `.field-mono`,
`.field-muted`, `.field-faint`, `.field-sr-only`, `.field-pull`.

## Spacing & structure

| Variable | Value | Typical use |
|---|---|---|
| `--space-1` … `--space-6` | `0.25 / 0.5 / 0.75 / 1 / 1.5 / 2.5rem` | Hairlines to major sections |
| `--field-header-height` | `56px` desktop / `52px` mobile | Fixed header band |
| `--field-rail-height` | `52px` desktop / `56px` mobile | Fixed rail band (compact on mobile) |
| `--field-gutter` | `clamp(1rem, 3.2vw, 2.75rem)` | Page / edge inset |
| `--field-ease` | `cubic-bezier(.2,.7,.2,1)` | Short UI transitions |

The fixed header and lower rail occupy reserved bands outside `<main>`; the
canvas safe area is `100vh − header − rail − gutters`. The homepage reserves
its safe area in `.field` (`margin-top: header-height`,
`min-height: calc(100svh − header − rail)`). The navigation index trigger sits
inside the header band, not over the canvas. The arrival calibration renders
inline in the rail's `#field-calibration-slot` so its SKIP control is present in
the first paint; it hands off at 3.6 s (under the 4.0 s cap, after the scene's
final calibration beat and field-boot sweep), is skippable by
click/Enter/Escape, is non-modal, locks neither focus nor scroll, and is absent
(no scan, no timer) for reduced motion and deep links. `SkipLink` remains the
first tab stop and targets `<main id="main-content">`. Native scroll is preserved:
`scroll-behavior: auto`, no `preventDefault`, no snap points, no scroll library.
The DOM-free `ScrollProbe` is mounted once in the root layout (inside
`FieldProvider`) so every route feeds the shared motion bus.

## States

- **Focus** — `:focus-visible` draws a 2px Glacier outline with 3px offset.
  Never removed. Native `<details>/<summary>` and tab strips stay keyboard
  operable.
- **Active / selected** — Glacier text or marker only, driven by
  `aria-current`, `aria-selected`, `data-active`. Idle labels are Alloy.
- **Warning** — Interference via `Status tone="warning"`.
- **Motion** — the manager-owned `FieldProvider` resolves
  `motionPreference: auto | normal | reduced | off` (legacy `full` is migrated
  to `normal`) against the OS preference, persists it under
  `localStorage["field:motion-preference"]`, and is the sole writer of
  `document.documentElement.dataset.motion` (`off` when `motionOff`, otherwise
  the effective `full`/`reduced`). `MotionToggle` is a four-option segmented
  control (`AUTO` / `NORMAL` / `REDUCED` / `OFF`) with 44px targets and
  `aria-pressed` on each option. AUTO and NORMAL name the OS-following device
  state in their status/label; REDUCED and OFF are labelled `OVERRIDE`. OFF is a
  static site: `SceneGate` does not mount the canvas and no effect runs, while
  all routes and DOM text remain complete. CSS collapses
  transitions/animations for `prefers-reduced-motion: reduce`,
  `:root[data-motion="reduced"]` and `:root[data-motion="off"]` with the same
  static rules. anime.js animates interface only; GSAP is scene/camera only.
- **Arrival proxies** — `SwarmConstruction` renders six aria-hidden,
  pointer-inert SVG agents (STRUCTURE / TYPE / GEOMETRY / DATA / RESEARCH /
  SIGNAL) over the real DOM in Phases A–F (≤5.6 s), first visit only via
  `field:v3:swarm-seen`, skippable from the rail slot by click/Enter/Escape.
  No focus move, no scroll lock, no effect inside the HUD bands; mobile halves
  the proxy budget and uses a 600 ms tap reveal. REDUCED/OFF write the settled
  state synchronously without creating a timeline.
- **Iris reveals** — `IrisReveal` wraps key headings in a six-blade CSS
  `clip-path` polygon animated 420 ms by anime.js. Text is real DOM from first
  paint; reduced/OFF apply the final clip synchronously. No reflow and no
  tracking change.
- **Motion Lab** — `/motion-lab` is a tool route linked discreetly from the
  INDEX overlay foot (`FX INDEX / MOTION LAB`), never from primary navigation.
  The ten-effect catalogue is interface-owned; prototype engines come from the
  manager-owned registry in `@/components/motion/lab/registry`.
- **Kinetic type** — `KineticText` (from `@/components/ui`) splits a plain string
  into word or letter units and animates translateY 0.28em→0, clip and opacity
  with anime.js (55 ms / 18 ms stagger, 420 ms / 260 ms `outCubic`). A hidden
  sizer reserves the widest tracking so tracking (±0.01 em from the base) and
  scale (≤1.03) driven by `motionBus.signals.scrollProgress` / `energy` at
  ≤10 Hz never reflow. The full string is real DOM text; reduced motion applies
  end states synchronously with no timer or rAF. Usage:
  `<KineticText as="h1" text={title} mode="word" reveal trackFrom={-0.01} trackTo={-0.015} />`.
  Share this component with inspector titles rather than introducing a second
  animation implementation.
- **Reactive navigation** — the header writes `--nav-track-boost` (≤0.02 em when
  E > 0.5, decaying) and `--nav-dot-scale` (≤1.15) from the shared energy ref at
  ≤10 Hz; the active dot fades/scales over 220 ms. INDEX opens with a 420 ms
  `clip-path: inset(...)` transition, keeps its focus trap, Escape restore and
  always-visible 2 px Glacier focus ring.
- **Pointer** — `Reticle` engages only on fine pointers and non-mobile tiers,
  restores the native cursor on controls and during text selection. Elements
  may opt in with `data-reticle-target="LABEL"`.

## Responsive breakpoints

| Tier | Width | Treatment |
|---|---|---|
| Desktop | ≥1100px | Full header nav, horizontal rail with shortcuts, two-column mastheads and home station list |
| Tablet | 720–1099px | Header nav retained; rail drops shortcuts; single-column mastheads |
| Mobile | <720px or coarse pointer | Header nav hidden, index control in header; one 56px rail band (no stacked shortcuts, ≥44px targets); scale moves to the right edge; no hover-dependent content |

Essential content is DOM text at every tier; the rail never overlaps copy.

## Export surface

- `src/components/shell` — `Header`, `LowerRail`, `NavigationIndex`,
  `CalibrationSequence`, `MotionToggle` (no-prop named components).
- `src/components/ui` — `Reticle`, `Panel`, `Tabs`, `Action`, `Status`,
  `SkipLink`, `KineticText` (plus prop types; existing signatures unchanged).
- `src/app/profile` — server page rendering `SectionSync section="profile"`
  and `ProfileDocument`.
- `src/app/contact` — server page rendering `SectionSync section="contact"`
  and `ChannelPanel`.

## Print

`@media print` isolates `.field-cv-print`: header, rail, index, calibration,
reticle, print control and masthead are hidden; colours are forced black on
white and external links print their URLs. No roll number, phone number or
student email is ever rendered.
