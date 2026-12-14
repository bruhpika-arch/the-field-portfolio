# THE TERMINAL — V2 QA report

Date: 2026-12
Evidence: `docs/screenshots/terminal-v2/` (production-build captures).

## Automated checks

```
npm run check   # typecheck + lint + tests + production build
```

All green: **47 tests / 10 files** (37 baseline + 10 net new terminal tests:
12 component, 6 parser-language), 18 static routes built.

New coverage includes: boot skip by typing, `clear` removing the boot record,
research/station stage mounting with URL parameters, aperture visualize/
inspect, suggestions for near-miss input (`reserch` → `research`), theme
switching, history persistence/recall, and parser units (alias
canonicalisation, URL round-trips, completion prefixes, station resolution).

## Browser verification (Chromium, SwiftShader)

Commands executed against the production build and measured in the DOM:

| Check | Result |
| --- | --- |
| Boot stages | `[00] VOID` … `[06] HANDOVER` appear in order; skip button present until done; input focused on fine pointers |
| `research` | stage title "Research index", URL `?view=research`, log mirrors the index |
| `open parallm / cheme / thermal` | station instrument mounts in stage; URLs `?view=<slug>`; ChemE momentum group and thermal Assembled/Exploded toggle present; `aria-pressed` flips on tap |
| `visualize aperture` | plate assembles group-by-group (filter reveal, 260 ms + 80 ms offsets); reduced/OFF start assembled |
| `inspect aperture` | live pointer readout (e.g. `θ 358° · r 0.17`); part list rendered |
| History | ArrowUp recalls last command; persisted between visits |
| Tab | `op` → `open `, `open th` → `open thermal `; double-Tab prints candidates (`cat clear contact`) |
| Suggestions | typing `resea` shows a `research` chip; tap fills the input; unknown `bogus` prints `command not found` plus guidance |
| `goto field` | navigates to `/field` via the experience transition |
| `theme contrast` | `data-theme="contrast"` applied and persisted |
| Back behaviour | Browser Back from inspect returns to aperture assembly; deep link `?view=cheme-llm` mounts ChemE-LLM, Back returns to the idle prompt |
| Mobile 390×844 | no horizontal overflow; stage reachable by scroll (top at 724 px after bounded panes); command chips and station cards tappable; thermal Exploded toggles |
| REDUCED | all 7 boot stages at once, no skip button, stage/caret animations `none` |
| OFF | `data-motion=off`, instant boot, no canvas mounted anywhere, stage animation `none` |
| Console | **0 errors** on `/terminal` and `/` in the production build |

Live production (after merging `feat/terminal-v2`): `/terminal` served the
new workbench within ~30 s; `open thermal` mounted Battery thermal
modelling at `?view=battery-thermal` with no overflow and zero console
errors; the landing plate renders the corrected geometry. Live captures:
`live-desktop.png`, `live-thermal.png`.

One transient hydration report was captured in the dev server while CSS
modules were being recompiled mid-edit; it did not reproduce in three
subsequent dev runs or in the production build (console clean on both routes).

## Layout measurements worth recording

- Desktop workstation is a definite-height grid (`clamp(30rem, 62vh, 42rem)`):
  measured stage height 558 px at 900 px viewport height with the prompt
  visible in the first screen. An earlier draft grew with log content
  (stage measured 877 px, prompt pushed off-screen) — fixed by bounding panes;
  output and stage body now scroll internally.
- Mobile document went from 2091 px (unbounded console) to 1679 px.

## Plate fix verification

After centring bands/ticks in `ApertureIndex`: tick ring inset 19 px inside
the plate box at desktop (560 px), 12 px at mobile (358 px); all bands inside
the box; no horizontal overflow on `/` or `/terminal`. Landing desktop/mobile
captures retaken: `docs/screenshots/v5/` (previous captures superseded).

## Limits

- No hardware-GPU measurement (SwiftShader only); the terminal itself mounts
  no canvas, so this does not affect its frame budget. The aperture plate is
  SVG; its tilt is bounded to 2.4° and disabled on touch/reduced/OFF.
- No screen-reader session; accessibility rests on DOM/ARIA inspection,
  keyboard tests (Tab, ↑/↓, Esc, focus outlines) and the log's `role="log"`.
- Touch was emulated, not a physical device.
- The three station instruments carry their own documented/illustrative
  labelling (e.g. "DATA UNAVAILABLE", "schematic geometry"), preserved as-is.
