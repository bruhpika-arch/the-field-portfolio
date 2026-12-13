# THE FIELD — orchestration record: V3 revalidation + V4 multi-experience

Owner: Principal Orchestrator (main session). Date: 2026-12-13.
Branch: `feat/v4-multi-experience-and-motion-revalidation` (worktree
`the-field-v4`), from `main` @ `31d8898`. `main` is not modified or merged
into in this run; no destructive operations, no force-push.

## Why this run exists

**V3 is already complete and merged** (PR #1; final QA PASS in
`docs/QA_REPORT.md` for `2f99ecc`, V05 Genie a documented non-blocking FAIL,
hardware-GPU fps NOT MEASURED). Commits after that QA pass (`a6a0263`
Motion Lab + swarm cursors, `1514d80` Aperture redesign, `31d8898` hero
rebuild / research declutter) changed graded surfaces without a fresh
V01–V20 verdict. This run therefore does two things, in order:

1. **Revalidate V3 motion on current HEAD** — audit FX-01…FX-10 production
   integration and the Motion Lab (§6 of the master brief), fix only
   evidence-backed gaps, re-run automated checks and browser verification.
2. **Implement V4** (below) — the multi-experience portfolio approved by
   the owner on 2026-12-13 ("v4 is approved do that too"), which lifts the
   `docs/TODO.md` §A gate "explicit owner instruction to begin V4".

## Routing decision (recorded before any route change)

Per `docs/CONTRACTS.md` ("manager owns the routing decision") and
`docs/ROADMAP.md` §5:

| Route | Decision |
|---|---|
| `/` | **Experience selector** (new). New identity: Harshith Bhardwaz Kenkari, "Choose how you want to explore." Content/links available immediately; arrival choreography never gates interaction. |
| `/field` | THE FIELD experience — the existing V2/V3 home page, moved (component/code reused, not rebuilt). |
| `/editorial` | THE EDITORIAL (new). |
| `/terminal` | THE TERMINAL (new). |
| `/lab` | THE LAB (new). |
| `/research`, `/research/[slug]`, `/profile`, `/contact`, `/motion-lab` | **Unchanged, direct URLs preserved.** |

Consequences recorded here: `site.nav` FIELD href `/` → `/field`; header
brand links to `/` (selector); sitemap gains `/field`, `/editorial`,
`/terminal`, `/lab`; `tests/shared.test.tsx` nav expectation updates to
`/field`. Browser history/direct links for the preserved routes are
unaffected.

## Agent hierarchy and file ownership (V4)

```
MAIN ORCHESTRATOR (manager: architecture, integration, QA, commits)
├── V2/V3 Coordination Manager — read-only audit: post-QA risk map, ownership
├── Creative Director / Motion Architect — read-only audit: FX-01…10 mapping
├── Performance & QA Agent — read-only audit: tests, modes, a11y, re-verify plan
├── Experience Selector Agent — src/app/page.tsx, src/app/page.module.css,
│     src/components/experiences/**
├── Editorial Design Agent — src/app/editorial/**, src/components/editorial/**
├── Terminal Interaction Agent — src/app/terminal/**, src/components/terminal/**
├── Scientific Lab Agent — src/app/lab/**, src/components/lab/**
│     (imports research ThermalEnvironment/ThermalChart read-only)
├── Shared Content Architecture — src/data/site.ts, src/data/profile.ts (new),
│     src/data/experiences.ts (new), src/data/projects.ts (read-only here)
├── Motion & Transition Agent — src/components/shell/ExperienceTransition.tsx,
│     Switch Experience triggers (LowerRail, NavigationIndex), Motion Lab modes
└── QA & Performance — docs/V4_QA_REPORT.md, docs/screenshots/v4-proof/**
```

Rules: one owner per file, no two agents edit the same file, subagents do
not commit; the manager reviews every deliverable against code and browser
evidence before accepting it. Implementation in this run is sequential by
the orchestrator under these ownership lanes (audits were parallel and
read-only). Approximate concurrency kept ≤3 auditors, per brief.

## Workstreams and dependency map

- **WS-A — V2/V3 on `main`:** untouched baseline.
- **WS-B — V4 + motion revalidation (this branch):**
  shared content layer → routing move (`/field`) → selector →
  Editorial/Terminal/Lab → transition/switch → Motion Lab modes → tests.
- **WS-C — Integration & creative QA (manager):** `npm run check`, browser
  pass over `/`, `/field`, `/editorial`, `/terminal`, `/lab`, `/motion-lab`,
  `/research` (desktop + mobile, Normal/Reduced/Off), recordings in
  `docs/screenshots/v4-proof/`, verdict in `docs/V4_QA_REPORT.md`.

Dependencies: selector/switch need `src/data/experiences.ts`; Terminal/Lab/
Editorial need the shared `src/data/profile.ts` extraction; `/field` move
must land before the new `/` to avoid a missing root route; transition
overlay is mounted in the root layout so it survives client navigation.

## Non-negotiables carried over

No fabricated facts/metrics/publications (shared data only, lab charts only
from `documentedThermalDatasets`); no private CV identifiers; DOM text stays
authoritative; Reduced/Off parity; selector usable without WebGL; only the
selected experience's heavy environment loads (FIELD scene only on `/field`
and inspector/research surfaces, as before); hardware-60fps claims only if
measured (they are not, in this environment).
