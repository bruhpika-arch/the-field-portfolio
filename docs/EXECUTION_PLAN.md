# THE FIELD — visual redesign execution plan (2026-11-28)

Owner: Portfolio Manager (main OpenCode session). This is a redesign of the existing implementation, not a rewrite. Preserve verified project data, routes and working architecture.

## Verified environment

- OpenCode v2.4.2; `opencode/hy4-flash-free` (Hy4 flash Free) is active and available; subagents inherit it (no model IDs invented).
- Main session has a `subagent` tool and acts as Portfolio Manager; specialists are launched with explicit path ownership from `docs/CONTRACTS.md`.
- Playwright MCP's default Chrome channel is unavailable; local Playwright CLI with bundled Chromium (`npx playwright screenshot --browser chromium`) works and is used for visual QA.
- Working tree had one pre-existing user change (`.gitignore` + `.vercel`); it is preserved untouched.
- Local Next.js 16 guides in `node_modules/next/dist/docs/` are authoritative.

## Phase 1 — Discovery and baseline (complete)

- Inspected repository, git history, remotes (`git@github.com:bruhpika-arch/the-field-portfolio.git`), README, docs, QA report, all routes/components/scenes/data, and ran the app on :3001.
- Captured baseline screenshots in `docs/screenshots/baseline/`.
- Independently verified the real upstream READMEs for ParaLLM-PyBaMM, ChemEng_finetuning and Thermal_throttling_comparison. Existing descriptions, caveats and figures match; no invented data was introduced and none should be added.
- Confirmed visual problems: flat concentric linework masquerading as an instrument; wallpaper 3D; oversized hero name; repetitive contour field; three identical station scenes; card-grid research index; opaque inspector control panel covering the scene; HUD overlap; generic typography.

## Phase 2 — Art direction and architecture

- Self-hosted Instrument Serif, Inter Tight and IBM Plex Mono in `public/fonts/` (no runtime font service).
- Creative Direction agent authors `docs/ART_DIRECTION.md`; manager approves before parallel implementation.
- Shared contracts and non-overlapping ownership in `docs/CONTRACTS.md`.
- Agents: Creative Direction; 3D Environment; Research Visualisation; Interface & Interaction; QA & Performance (independent review).

## Phase 3–5 — Core environment, research visualisations, interface (parallel)

Three implementation agents work concurrently on disjoint paths. Each imports shared APIs from `docs/CONTRACTS.md`; no agent commits. Manager integrates.

## Phase 6 — Profile and signal

Interface agent refines editorial pages using `src/data/site.ts` only; no private identifiers.

## Phase 7 — QA and visual iteration

QA agent independently reviews `npm run check`, all seven routes, interactions, reduced motion, WebGL fallback, responsive layouts, console errors, scientific integrity and privacy, captures `docs/screenshots/final/**`, and records verdicts in `docs/QA_REPORT.md`. Manager fixes rejected items and QA re-verifies.

## Phase 8 — Final integration

Manager personally inspects every route at desktop, tablet and mobile sizes against the acceptance criteria, reviews the final diff for secrets/generated files, makes incremental commits on `main`, and reports honestly about push/deployment status.

### Outcome (2026-11-28)

- All five specialists were actually launched: Creative Direction authored the authoritative `docs/ART_DIRECTION.md`; 3D Environment, Research Visualisation and Interface & Interaction implemented disjoint path assignments; QA & Performance reviewed independently and initially **rejected** two blocking mobile criteria (C06 label collision, C14 inspector band/dock contract). The manager routed fixes to the owning agents, rebuilt, and QA re-verified with a **PASS** verdict across C01–C20.
- Real console errors found in the baseline (hydration mismatch, inspector unmount race) are gone; only a dependency-internal `THREE.Clock` deprecation and intermittent Next CSS-preload warnings remain.
- `npm run check` passes: typecheck, lint, 9/9 tests and a 13-route production build.
- Documented non-blocking deviations: continuous damped scroll (stable, C19 passes) instead of quantised zones with lockout; 5 mobile scale ticks; long reading aside below the scene band. Tablet touch targets were extended to ≤900px as a final accessibility polish.
