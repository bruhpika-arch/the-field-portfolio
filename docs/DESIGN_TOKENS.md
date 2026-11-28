# THE FIELD — design tokens & interface system

Owner: Interface / Design Engineer. Source of truth for colour is
`src/lib/tokens.ts`; the same values are mirrored as CSS custom properties in
`src/app/globals.css`. This document describes how the interface layer uses
them.

## Art direction

Hybrid instrument × cold experimental. The interface reads as a research
archive / measurement device: dense aligned labels, fine technical dividers,
restrained borders and strong contrast. Void and Graphite dominate. Frost
carries important content, Alloy carries annotation, Glacier marks active or
selected signals only, and Interference is reserved for rare warning states.
No constant glow, no electric gradients, no glass-card treatment.

## Palette

| Token | CSS variable | Hex | Role |
|---|---|---|---|
| Void | `--void` | `#0A1013` | Primary field / page background |
| Graphite | `--graphite` | `#182125` | Raised surface, subtle fills |
| Frost | `--frost` | `#E6ECEB` | Primary content and high-contrast controls |
| Alloy | `--alloy` | `#A9B9BC` | Annotations, labels, secondary text |
| Glacier | `--glacier` | `#91BEB4` | Active / selected signals, focus ring |
| Interference | `--interference` | `#89849F` | Rare warning tone (`--field-warning`) |

Derived variables (always computed from the palette via `color-mix`, never raw
hex in components):

- `--field-line` / `--field-line-strong` — fine dividers and borders.
- `--field-ink-muted` / `--field-ink-faint` — secondary and tertiary text.
- `--field-surface` — raised surface inside panels.
- `--field-glacier-wash` — selected-row wash, very low opacity.

## Typography

Three roles, exposed as CSS variables so `layout.tsx` may replace the fallback
stacks with `next/font/google` CSS variables (`--font-display`,
`--font-interface`, `--font-instrument`). The fallback stacks are system-only
and work offline.

| Variable | Role | Usage | Fallback stack |
|---|---|---|---|
| `--font-display` | Display grotesk | Page titles, record headings, index names | Arial Narrow / Helvetica Neue / Liberation Sans Narrow / system-ui |
| `--font-interface` | Interface sans | Body copy, descriptions, summaries | system-ui / Segoe UI / Roboto / Helvetica Neue |
| `--font-instrument` | Instrument mono | Coordinates, IDs, units, indexes, statuses, controls | ui-monospace / SFMono-Regular / Menlo / Consolas |

Utility classes: `.field-display`, `.field-mono`, `.field-muted`,
`.field-faint`, `.field-sr-only`. Display text is uppercase with tight
letter-spacing; mono text is uppercase with wide tracking (`.13em`).

## Spacing & structure

| Variable | Value | Typical use |
|---|---|---|
| `--space-1` | `0.25rem` | Hairline gaps, tag gaps |
| `--space-2` | `0.5rem` | Tight control padding |
| `--space-3` | `0.75rem` | Row gaps |
| `--space-4` | `1rem` | Default block gap / panel padding |
| `--space-5` | `1.5rem` | Section separation |
| `--space-6` | `2.5rem` | Major section separation |

Structural constants:

- `--field-header-height` — `56px` desktop / `52px` mobile.
- `--field-rail-height` — `52px` desktop / `152px` mobile (stacked navigation).
- `--field-gutter` — `clamp(1rem, 3.2vw, 2.75rem)`.
- `--field-ease` — `cubic-bezier(.2,.7,.2,1)` for short UI transitions.

Layout contract: the layout owns `<main id="main-content">` (target of
`SkipLink`). Route pages root at `.field-page` and reserve bottom space with
`--field-rail-height`.

## States

- **Focus** — `:focus-visible` always draws a 2px Glacier outline with 3px
  offset. Never removed. Native `<details>/<summary>` and tab strips remain
  keyboard operable.
- **Active / selected** — Glacier text or marker only (`aria-current`,
  `aria-selected`, `[data-active="true"]`). Selected rows get a very faint
  glacier wash.
- **Idle** — Alloy / muted text with hairline borders.
- **Warning** — Interference via `Status tone="warning"`.
- **Motion** — `MotionToggle` writes `data-motion` on `<html>`. CSS collapses all
  transitions/animations for `prefers-reduced-motion: reduce` and for
  `:root[data-motion="reduced"]`. Calibration resolves immediately and is
  non-modal.
- **Pointer** — `Reticle` engages only on fine pointers and desktop tier. It
  restores the native cursor on `a`, `input`, `button`, `textarea`, `select`,
  `summary`, `[role="button"]`, editable regions and during text selection.
  Elements may opt into geometry alignment with `data-reticle-target="LABEL"`.

## Responsive breakpoints

| Tier | Width | Treatment |
|---|---|---|
| Desktop | ≥1100px | Full header nav, horizontal rail, two/three-column page grids |
| Tablet | 720–1099px | Header nav retained; rail drops shortcut links; single-column page mastheads and channel layout |
| Mobile | <720px or coarse pointer | Header nav hidden; rail stacks into vertical navigation with ≥44px targets; record blocks and CV collapse to one column; index rows become two-line; no hover-dependent content |

Touch targets are at least 44px on mobile. All essential content is present as
DOM text at every tier.

## Export surface

- `src/components/shell` — `Header`, `LowerRail`, `NavigationIndex`,
  `CalibrationSequence`, `MotionToggle` (all no-prop named components).
- `src/components/ui` — `Reticle`, `Panel`, `Tabs`, `Action`, `Status`,
  `SkipLink` (plus their prop types).
- `src/app/profile` — server page rendering `SectionSync section="profile"` and
  `ProfileDocument`.
- `src/app/contact` — server page rendering `SectionSync section="contact"` and
  `ChannelPanel`.

## Print

`@media print` isolates `.field-cv-print`: instrument chrome (header, rail,
index, calibration, reticle, print control, masthead) is hidden, colors are
forced to black on white and external links print their URLs. On routes without
a CV section the normal DOM prints with the same light-color overrides.
No roll number, phone number or student email is ever rendered.
