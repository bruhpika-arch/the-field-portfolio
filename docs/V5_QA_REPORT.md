# THE FIELD — V5 QA report

Date: 2026-12
Scope: the V5 landing rebuild (`/`), the selector swarm, the Aperture Assembly
elevation on `/field`, and the motion-preference persistence fix.
Evidence: `docs/screenshots/v5/` and `docs/screenshots/audit-v5/`.

## What changed

| Area | Change |
| --- | --- |
| Landing | Four-card grid replaced by a two-column title page: identity and a four-row typographic index on the left, a drawn aperture plate with a live readout on the right. Four unequal partial bands, a 72-tick graduate ring, datum marks, a slow sweep, a probe with contour rings and a six-blade lens carrying the active world number and name. |
| Landing interaction | Hovering or focusing a row previews that world in the plate and the readout. Every row is a real link from first paint. |
| Swarm | Six agents (structure, cartographer, geometry, type, research, supervisor) draw a proxy plate and then build the real title, brief, plate and rows on one GSAP timeline. Session-scoped once-per-session run with a real Replay control in the plate header. |
| Motion | Reduced/OFF mount no swarm; the replay chip is disabled and reports "Swarm off". A cancelled run no longer leaves `data-constructing` on the host. An explicit AUTO choice now persists across reloads instead of being migrated to NORMAL. |
| Aperture | A memoised procedural environment (four palette `Lightformer`s baked once into a 64 px cube map), hero-owned material clones with raised metalness and controlled `envMapIntensity`, a stepped bezel with six bolt heads around the optical face. |
| Camera | Hero framing moved slightly closer (`z` 7.4 → 7.05) and toward the object's right-of-centre composition. |

## Verification

Commands (all green):

```
npm run typecheck
npm run lint
npm test          # 37 tests / 9 files
npm run build     # 18 static routes
```

Browser checks (Chromium 1255 driven by playwright-core, SwiftShader
software WebGL, `--enable-unsafe-swiftshader`):

| Check | Result |
| --- | --- |
| `/` desktop 1440×900 | no horizontal overflow; document 1060 px; title 77.04 px; plate 560×560 at y 124; first index row at y 636; 4 rows linking `/field`, `/editorial`, `/terminal`, `/lab`; 0 console/page errors |
| `/` tablet 834×1112 | no overflow; document 1771 px; title 70.06 px; plate 480×480 stacked below the index |
| `/` mobile 390×844 | no overflow; document 1559 px; title 48.36 px; plate 358×358; 0 errors |
| Hover row 2 | readout switches to `02 / 04 THE EDITORIAL`; exactly one active band and one active row |
| Swarm (fresh session) | starts once, completes, sets the session flag, leaves every row clickable; after Replay it completes again |
| Swarm skip | SKIP ends the run immediately: `data-constructed` set, session flag written, no staging styles left on the page, rows stay clickable |
| Keyboard | second Tab stop is row 2's link with a 2 px Glacier outline |
| REDUCED preference | `data-motion="reduced"`, no swarm mounted, replay disabled reading "Swarm off", sweep/orbit animations off, no pointer tilt |
| OFF preference | `data-motion="off"`, same as above |
| AUTO + OS reduce | `data-motion="reduced"`, no swarm (with the explicit-AUTO marker) |
| Legacy stored `auto` | migrated to NORMAL, as documented |
| `/field` hero | canvas 1199×659 at DPR 0.85; renderer SwiftShader; 0 errors; mean luminance 20.47, 12.25 % lit, 1.66 % bright |

Live production (after pushing the merge): the new landing was served within
30 s; live desktop 1440 re-measured 1060 px document, 560 px plate at y 124,
four correct row links and zero errors; live mobile 390 re-measured 1559 px and
no overflow; live `/field` rendered the canvas with mean luminance 20.48 and
bright share 1.66 %, matching the local environment measurement below.

Aperture A/B (same page, same viewport, environment temporarily removed and
restored): mean luminance 19.09 → 20.47 (+7.2 %), bright-pixel share
1.49 % → 1.66 % (+11 %). The environment adds controlled surface response; it
does not blow the frame out.

## Motion semantics

The app's default is explicit NORMAL, which always performs; AUTO is the
opt-in that follows the OS. `prefers-reduced-motion` still disables CSS
animation as a safety net. An AUTO selected from the four-way control is now
marked in storage so it survives reload; a bare legacy `auto` value is still
treated as the old V3 default and migrated to NORMAL.

## Limits of this verification

- No hardware-GPU measurement was made; WebGL here is SwiftShader, so no
  frame-rate claim is made.
- Composition was checked by captured screenshots and measured layout (sizes,
  positions, overflow, contrast of active states), not by a human design
  sign-off. The screenshots are committed for that review.
- No screen-reader session was run; accessibility findings come from the DOM,
  ARIA attributes and keyboard tests.
- Touch behaviour was emulated in Chromium; no physical device was used.

## Notes for the next pass

- On tablet and mobile the plate sits below the index by design (the index is
  the primary navigation). It is visible only after a short scroll.
- The hero instrument is intentionally the only place a cube map is baked; if
  more palette emitters are added, keep `frames={1}` and the memoised subtree
  so a hover never re-bakes it.
