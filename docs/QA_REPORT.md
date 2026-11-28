# THE FIELD — Independent QA / Performance Review (re-verified final build)

**Reviewer:** QA & Performance subagent (read-only on implementation).
**Date:** 2026-11-28 (re-verification after manager remediation). **Target:** fresh production server at `http://localhost:3000` (`next-server v16.4.6`, PID 49866; dev server on `:3001`).
**Scope:** `docs/ART_DIRECTION.md` §9 C01–C20, `docs/CONTRACTS.md`, all 7 product routes + `sitemap.xml` / `robots.txt` / `icon.svg` / `opengraph-image` / PDF CV, desktop 1440×900, tablet 820×1180, mobile 390×844, real Chromium (SwiftShader WebGL), keyboard, reduced motion, WebGL-off, contrast, fonts, scientific integrity and privacy. No implementation file was modified.

## Verdict

**PASS — delivery is no longer blocked.** All 20 criteria now pass. The four defects from the previous review were fixed and independently verified: the mobile gallery label is clear of geometry (C06), the mobile scale no longer overlaps the apparatus (C09), the inspector scene band is 46vh with a 60%-width dock at both mobile and tablet (C14), and the INDEX trigger no longer overlaps `SIGNAL` (C15). The skip link now moves focus, the rail label has an 8 px gap, home body copy is Frost, research rail values are 10 px, and H1 is the first heading on every route. Remaining items are Minor deviations listed below; none is a §9 blocking criterion.

## C01–C20 acceptance checklist

| # | Criterion | Result | Evidence |
|---|---|---|---|
| C01 | Palette fidelity | **PASS** | Only token definitions carry raw hex (`src/app/globals.css:54–59`; print-only `#fff/#000/#999` at `:1751–1801`). Glacier appears only on active states (probe tip, active nav dot, selected tab/rail marker) in `final/desktop-home.png`, `desktop-thermal.png`, `tablet-inspector.png`. |
| C02 | Anti-patterns absent | **PASS** | No gradient / backdrop-filter / blur / bloom declarations in `src/app` or `src/components` except `box-shadow:none` in print. Baseline rings, cards, opaque panel and dev badge are gone in every `final/*.png`. |
| C03 | Engineered object in still | **PASS** | `final/desktop-home.png`: thick offset gimbal arcs with depth/occlusion, diagonal gantry, matte core, probe with one Glacier tip and frosted planes; reads as machined apparatus. |
| C04 | Asymmetry / partial arcs | **PASS** | `final/desktop-home.png`: arc gaps and beveled caps upper-left/lower-right, open upper-right wedge, no closed circle. |
| C05 | Material / lighting hierarchy | **PASS** | `final/desktop-home.png`: short alloy specular breaks, dark matte core, two translucent planes, single Glacier probe highlight; no emissive glow. |
| C06 | Homepage dominance | **PASS (was FAIL)** | Desktop: object ≈625/900 px ≈69% of frame, centre right, lower-left clear. Mobile: `final/mobile-home.png` + zoom show geometry ending above the kicker at y≈482; label children at y=482–756 (name 517–576, discipline 594–630, description 642–688, CTA 712–756) are fully clear. `src/app/page.module.css:272–277` (`translateY(-17%) scale(.94)`, origin 50% 30%). |
| C07 | Gallery label | **PASS** | Computed `Instrument Serif` 40 px desktop / 28 px mobile, tracking −0.4 px, one CTA; `final/desktop-home.png`, `final/mobile-home.png`. |
| C08 | No right panel / negative space | **PASS** | No right-hand metadata panel; upper-right/lower-right Void in `final/desktop-home.png`. |
| C09 | Measurement annotation | **PASS (was FAIL)** | Desktop: one left-edge scale (x=66–95), no H1 overlap. Mobile: 5 visible marks (1.00 / 0.75 / 0.50 + two hairlines) confined to x=327–374, y=74–140 in clear Void above/right of the apparatus (`final/mobile-home.png`, zoom-confirmed); no overlap with the label or probe. `src/app/page.module.css:279–289`. |
| C10 | Three distinct stations | **PASS** | `final/desktop-parallm.png` (fanned document planes + routed paths), `desktop-cheme.png` (strata + faceted core), `desktop-thermal.png` (tilted cross-section + isotherms) are unmistakably different. |
| C11 | Station colour / interaction | **PASS** | Stage selection updates detail and Glacier path; thermal material/metric switch re-rendered chart (11 SVG bars, 3-row data table) and `Data unavailable` states. No rainbow heat map. |
| C12 | Research index instrument | **PASS** | `final/desktop-research.png`: three spatially placed previews on one shared rail with DOM labels; complete semantic text list below. No card grid. |
| C13 | Accessible spatial selection | **PASS** | Text-list focus mirrors `aria-current` and rail marker; WebGL-off `/research` has 3 station links + 3 text links, 0 canvases, 1 fallback. |
| C14 | Inspector split and dock | **PASS (was FAIL)** | Desktop: 58/42 split, dock 44 px / 41% scene width. Tablet: scene band 543 px = 46vh, dock 56 px / 60%, first copy at y=627 (28 px after band). Mobile: scene band 388 px = 46vh, dock 56 px / 60%, first copy at y=469 (29 px after band) — `final/mobile-inspector.png`, `final/tablet-inspector.png`, `src/components/inspector/SpatialInspector.module.css:383–461`. No opaque panel over the scene; reading prose begins promptly beneath the band. |
| C15 | Fixed HUD isolation | **PASS (was minor)** | Measured nav/INDEX overlap = **0 px** at 1440, 820 and 390 (`src/app/globals.css:541–546`, `:740–752`). Rail label gap measured **8 px** (`LowerRail.tsx:51–56`, `globals.css:617–622`). No index/badge/chip/hint over scene or paragraph text. |
| C16 | Fonts and scale | **PASS** | All five `/fonts/*.woff2` return 200; `document.fonts.check()` true for all three families on every route; research rail value now computed **10 px** (`research.module.css:933–938`); home description computed `rgb(230,236,235)` (Frost) at 15 px. |
| C17 | Editorial vs technical voice | **PASS** | Serif editorial vs wide-tracked mono annotations consistently distinct; previous Alloy body-copy drift fixed (`src/app/page.module.css:109–117`). |
| C18 | Guided choreography | **PASS** | Establishing → probe close → pullback framings observed at scroll p=0/0.5/1; one-shot GSAP intro and damped station transitions; no spin/auto-orbit. |
| C19 | Motion safety | **PASS** | `prefers-reduced-motion: reduce` sets `html[data-motion="reduced"]`, transition ≈1e-5 s; after settle, reduced vs full framing at p=0.5 differs by mean 0.35/255 per channel (same composition); no oscillation. |
| C20 | Integrity and robustness | **PASS** | All 7 routes + sitemap/robots/icon/OG/PDF 200, unknown path 404; console clean (errors/pageerrors: 0; HTTP ≥400: 0; failed requests: 0). 94.6%/92.8% + caveat, 763/774 + unresolved-discrepancy note, 72.34/45.01/58.12/45.03 + `Data unavailable`, no live-LLM claim, no placeholder DOI value, no private identifiers. H1 is first heading on all 7 routes; `main` has `tabindex="-1"` and skip link focus lands on `MAIN#main-content`. |

## Findings

No Critical or Major findings remain. The previous blocking C1/C2 and Major M1/M2 are verified fixed and closed.

### Minor — remaining deviations (non-blocking)

**m1 · Tablet touch targets below 44 px.** At 820×1180 the inspector stage buttons measure 36 px high, `Expand` 32 px, `Close` 40 px and prev/index/next 40 px; the 44 px rule in `src/components/inspector/SpatialInspector.module.css:452–458` and `src/components/research/research.module.css:1087–1100` only applies at ≤620 px. Mobile (390 px) has **no** sub-44 px controls. §6 requires ≥44 px on mobile only, so this does not fail C14, but tablet users on touch devices get smaller targets. Optional fix: apply the 44 px minimum at ≤900 px.

**m2 · Reading panel remains far below the scene band on small screens.** With the scene correctly at 46vh, the stage's interactive instrument copy is long, so the reading `<aside>` begins at y=1418 (mobile) / y=1472 (tablet). The scene-side copy itself begins 28–29 px after the band, so §6's "scene above reading text" is satisfied; this is a consequence of keeping the full instrument DOM in the stage, not a contract failure.

**m3 · Mobile scale is 5 ticks, not 6.** `src/app/page.module.css:279–289` hides marks `n + 6`, leaving three labelled values plus two hairlines. Confined to the upper-right Void, non-essential and non-overlapping (C09 pass); §3's "6 ticks" wording is a small deviation from the manager's deliberate reduction to 5.

**m4 · §8 scroll quantisation deviation (unchanged).** Scroll is mapped through continuous damping (`src/components/scroll-probe.tsx`, `CameraRig.tsx`) rather than the specified quantised ±0.03 zones with ≥180 ms lockout. Motion remains stable and reversible at boundaries; C19 passes on observed behaviour.

**m5 · Console noise (accepted/low).** `THREE.Clock: This module has been deprecated` from `@react-three/fiber` internals on WebGL routes — explicitly acceptable. Intermittent CSS "preloaded but not used" warnings on some routes — non-blocking. No hydration mismatch and no inspector unmount errors were reproduced during direct loads or prev/next/close navigation.

**m6 · README drift resolved.** The manager corrected `README.md:47` (no shader claim) and `:98/:125` ("open channel" wording); no remaining documented mismatch was found in this review.

## Verification appendix

- **`npm run check`: PASS (independently re-run).** Typecheck clean, ESLint clean, 2 test files / 9 tests passed, Turbopack production build compiled, 13 static routes generated; exit code 0. Re-run *before* captures so the rebuild could not disturb the live server.
- **Direct loads:** all 7 routes 200; `/sitemap.xml`, `/robots.txt`, `/icon.svg`, `/opengraph-image`, `/cv/harshith-bhardwaz-kenkari-cv.pdf` 200; unknown path 404.
- **Console:** 0 errors / 0 pageerrors / 0 failed requests / 0 HTTP ≥400 across `/`, `/research`, all three inspectors, `/profile`, `/contact` and prev/next/close navigation; warnings limited to m5.
- **Interactions:** skip link is first tab stop and now moves focus to `MAIN#main-content`; index overlay opens via trigger and `/`, traps focus, closes on Escape and restores trigger focus; tabs support click/ArrowRight/ArrowLeft/Home/End with roving focus and `tabpanel` sync; expand toggles `aria-pressed`; thermal metric switch updates chart/table; prev/next/close navigate cleanly; motion toggle sets `html[data-motion="reduced"]` and `aria-pressed=true`.
- **WebGL fallback:** with `getContext('webgl*')` stubbed to null, 0 canvases, exactly 1 `[data-scene-fallback]`, 3 station links + 3 text links on `/research`; inspector keeps 5 tabs and chart/table; no page errors.
- **Reduced motion:** `prefers-reduced-motion: reduce` sets the reduced attribute and zeroes transitions/animations; framing matches full motion (0.35/255 mean pixel difference after settle).
- **Layout:** no document horizontal overflow at 1440, 820 or 390 px; nav/INDEX overlap 0 px at all three; mobile touch targets all ≥44 px.
- **Contrast:** smallest 10–11 px labels composite to **5.35:1** over Void (AA pass); visible 2 px Glacier focus ring confirmed.
- **Scientific integrity:** PARALLM results/evidence carry 94.6%/92.8%, the 37-item/six-document/three-run caveat, "supplied evidence windows, not end-to-end retrieval" and "No experimental validation is claimed"; ChemE carries 763/774 with an explicit unresolved-discrepancy note and "does not connect to a live LLM"; thermal carries all documented console values, `Data unavailable` states and omits the placeholder DOI value. `Data unavailable` also renders with WebGL off.
- **Privacy:** no roll number, phone, student email, credentials or private keys in source, docs or rendered DOM; only the professional Gmail address (env-overridable), GitHub profile and CV LinkedIn URL are published. LinkedIn returns HTTP 999 to `curl` (anti-bot), not a broken link; all other external links return 200.
- **Screenshots reviewed (all 11 opened and compared to baseline and C01–C20):** `docs/screenshots/final/desktop-home.png`, `desktop-research.png`, `desktop-parallm.png`, `desktop-cheme.png`, `desktop-thermal.png`, `desktop-profile.png`, `desktop-contact.png` (1440×900); `mobile-home.png`, `mobile-research.png`, `mobile-inspector.png` (390×844); `tablet-inspector.png` (820×1180). Mobile label and scale regions were additionally zoomed for the C06/C09 judgement.

## Sign-off note

The manager may sign off. Optional polish: m1 (tablet target sizes), m2 (small-screen reading-panel distance), m3 (5 vs 6 mobile ticks) and m4 (§8 documentation deviation) can be scheduled as follow-ups; none requires a re-capture for acceptance.
