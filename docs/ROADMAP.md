# THE FIELD — roadmap

Owner: Portfolio Manager. Registered: 2026-12-13; detailed implementation
brief (exact selector choreography, per-experience animation systems,
switching transition, visual-proof requirements) registered the same day —
see §3A–§3D and §10. This file is the official milestone roadmap.
`docs/EXECUTION_PLAN.md` records how each milestone was executed;
`docs/TODO.md` is the actionable checklist derived from this roadmap.

The owner-supplied moodboard attached to the detailed brief is the initial
art-direction and composition reference (selector with four spatial portals,
experience index rail, per-experience panels, user journey Enter Portfolio →
Explore Selector → Choose Experience → Seamless Transition → Enter Your
Chosen World, and motion highlights: liquid cursor, hyperspace tunnel,
particle disintegration, 3D object flip, cylinder carousel). It is a
moodboard and composition guide, **not a pixel-perfect specification**; the
design must be developed into a polished, original experience.

| Milestone | Status |
|---|---|
| V2 — visual foundation | **Complete** (QA-passed `main` baseline; see `docs/EXECUTION_PLAN.md`, `docs/QA_REPORT.md`) |
| V3 — motion experience layer | **Complete** (final QA verdict PASS in `docs/QA_REPORT.md`; V05 is a documented non-blocking FAIL) |
| V4 — multi-experience portfolio | **IMPLEMENTED on branch** `feat/v4-multi-experience-and-motion-revalidation` (owner-approved 2026-12-13; browser-verified per `docs/V4_QA_REPORT.md`, awaiting owner visual review before merge) |

---

## V4 — MULTI-EXPERIENCE PORTFOLIO

**Status: IMPLEMENTED on the V4 branch (2026-12-13) — owner instructed implementation, browser-verified, awaiting owner visual review before merge.**

Objective: Transform THE FIELD from a single-design portfolio into a
collection of independently art-directed experiences connected by one shared
portfolio content system.

### 1. Concept

Instead of presenting the work through one fixed website design, visitors
choose between multiple completely different artistic interpretations of the
same portfolio. The homepage becomes an interactive **experience selector**.
Each choice opens a different visual world with its own art direction,
typography, layout, navigation, animation system, interaction design, visual
environment, page transitions and presentation style — while every experience
presents the same person with the same accurate portfolio information.

**One portfolio. Multiple artistic experiences.**

### 2. Proposed experiences

These are proposed directions, not final locked designs:

1. **THE FIELD** — immersive experimental digital environment: cinematic
   WebGL, 3D environments, interactive mechanical apparatus, spatial research
   stations, particle effects, liquid cursor interactions, scroll-driven
   camera choreography, experimental transitions. This is the primary
   experience developed through V2 and V3; in V4 it becomes one experience
   among four, not a re-theme of the others.
2. **THE EDITORIAL** — high-end editorial and typographic portfolio:
   exceptional typography, Swiss-inspired grids, asymmetric compositions,
   large editorial headlines, art-directed project visuals, elegant
   transitions, minimal but expressive interaction, strong whitespace and
   hierarchy. Must feel like a creative director's portfolio, not a generic
   minimalist template.
3. **THE TERMINAL** — experimental computational interface: terminal-inspired
   navigation, command-driven interaction, monospace typography,
   computational diagrams, technical logs, interactive prompts, animated
   system readouts, distinctive transitions. All commands must work or behave
   as clearly labelled interactive navigation shortcuts — no fake
   functionality.
4. **THE LAB** — scientific research and data-driven experience: scientific
   visualisations, interactive charts, simulation-inspired environments,
   data-driven storytelling, research diagrams, material and thermal
   visualisations, technical annotations, experimental layouts. Engineering
   research is the central visual language; no experimental results or
   measurements may be fabricated.

### 3. Experience selector — the entry point

The master homepage introduces the identity — **HARSHITH BHARDWAZ KENKARI**,
*Chemical Engineering / Computational Modelling / Applied AI* — and the
invitation **"Choose how you want to explore."**

The four experiences must be encountered as distinct visual environments, not
four conventional rectangular cards. Concepts to explore in the design phase:
spatial portals, a rotating experience instrument, four environmental zones, a
dimensional gallery, or an interactive multi-world interface. Each experience
needs a recognisable visual preview, hover/pointer preview, a short animated
introduction, a clear title and description, a selection transition, and
keyboard and touch navigation. The selector itself should feel like a
memorable interactive artwork.

### 3A. Selector animation choreography (specified)

- **Sequence A — initial arrival (~4–6 s, skippable).** 00.0–01.0 dark
  environment, faint measurement grid, tiny particles at differing depths,
  subtle light source reveals the scene. 01.0–02.0 four spatial structures
  emerge from darkness at different depths; thin connecting lines draw
  between them. 02.0–03.5 portals move to final positions, miniature
  environments become visible, titles reveal through masked typography.
  03.5–05.0 identity, supporting description and "Choose how you want to
  explore" appear; interface becomes interactive. **All content is
  accessible immediately** — the choreography plays independently and never
  gates DOM readiness; visitors never wait for it.
- **Sequence B — portal hover.** Selected portal moves slightly toward the
  camera (depth/scale increase, internal environment more active, light
  sweep across its geometry, title more prominent, descriptive preview);
  other portals subtly recede; spring-like interpolation with damping;
  smooth return on exit. Mobile uses tap-based previews.
- **Sequence C — portal selection.** Focus the chosen portal, move the
  camera toward it, recede the others into darkness, expand the selected
  environment beyond the viewport, and reveal the destination via clip-path
  or spatial mask — short and deliberate, finishing without a visible hard
  cut where possible, with cancel/skip where appropriate. Direct
  navigation and browser history must work.

### 3B. Per-experience animation systems (specified)

- **THE FIELD** — reuse the approved V2/V3 implementation; do not rebuild
  unnecessarily. Signature: 3D flythrough, liquid cursor reveal, object
  momentum, particle disintegration, spatial station transitions.
- **THE EDITORIAL** — (A) typographic arrival: headings reveal through
  vertical masks, staggered word/line entry, descriptions after headlines,
  letter-spacing settles; (B) image reveals behind geometric clipping masks
  that expand/slide away, subtle parallax, restrained hover transformation;
  (C) scroll storytelling with staggered section reveals and differential
  image speeds, masked page transitions; (D) project inspection expanding
  into a full editorial case study that feels like opening a publication
  (page-like movement selectively, no exaggerated book-flip). Premium
  editorial hierarchy, asymmetry, large imagery, generous whitespace,
  monochrome with restrained material accents — never a generic minimalist
  template.
- **THE TERMINAL** — (A) restrained system-boot sequence (blinking cursor,
  progressive status, project data loading); (B) character-by-character
  typing and line-by-line output with natural syntax colour, interruptible/
  skippable; (C) wireframe geometry assembling, nodes connecting
  progressively, meaningful data-value transitions, diagrams responding to
  selection; (D) navigation by genuine working commands or direct controls,
  unknown commands returning a helpful response — never pretending to run
  functionality that does not exist, and easy for non-command-line visitors.
- **THE LAB** — (A) scientific arrival: 3D specimen in a dark lab
  environment, measurement guides assembling, labels attaching, charts
  revealing in sequence; (B) data visualisation: progressive line drawing,
  axes/labels in order, points on actual datasets, smooth comparison modes,
  precise values on hover; (C) specimen inspection: drag-rotate 3D models,
  internal structures revealed, meaningful exploded views, reassembly on
  command; (D) research storytelling with progressively built diagrams and
  animated process connections via measurement motifs. Real project datasets
  wherever available; never invent values or simulation outcomes; label
  illustrative animations explicitly.

### 3C. Experience switching animation (specified)

A persistent **SWITCH EXPERIENCE** control in every experience: current
experience pauses/transitions to a safe state, its environment recedes, a
transition layer takes over, the selector appears with the current
experience indicated, the visitor chooses, and the destination opens —
approximately **0.8–1.8 s** total, without reloading the whole application,
preserving browser navigation and direct links. The preferred experience is
remembered without preventing change.

### 3D. Global animation quality (specified)

Deliberate timing and easing, spring-based interaction where appropriate,
smooth interpolation, no abrupt property changes, staggered sequences,
motion that explains hierarchy and spatial relationships, moments of
stillness between energetic sequences, and no animation overload — every
animation must have a purpose; not every object animates continuously.

### 4. Shared content architecture (critical requirement)

All experiences consume **one** shared content source, independent of
presentation components. A correction to a project description must appear in
every experience automatically; content must never be duplicated across four
implementations. The shared layer covers: personal identity, biography,
education, research interests, research experience, internships, projects,
technical skills, publications (only if verified), CV, contact information,
GitHub and LinkedIn links, project repositories and demonstrations.

The current seed of this layer is `src/data/site.ts`, `src/data/projects.ts`,
`src/data/parallm.ts`, `src/data/cheme.ts` and `src/data/thermal.ts`. Before
V4 implementation, that layer must be audited against the inventory above and
any gaps filled only from verified owner sources (see
`docs/RESEARCH_DATA.md` for sourcing rules). See the V4 reservation in
`docs/CONTRACTS.md`.

### 5. Independent experience architecture

Each experience is independently developed and maintainable, with its own
internal navigation, sharing the same project data. Proposed routing
(**proposal only** — the existing routing must be reviewed before any final
decision; today `/` is THE FIELD home and `/research`, `/research/[slug]`,
`/profile`, `/contact`, `/motion-lab` are live routes whose direct URLs must
keep working):

- `/` — master experience selector
- `/field` — THE FIELD
- `/editorial` — THE EDITORIAL
- `/terminal` — THE TERMINAL
- `/lab` — THE LAB

Visitors must be able to switch experiences without losing their place
unnecessarily, via a persistent but unobtrusive **"Switch Experience"**
control. Direct URLs and browser history must work correctly. The selected
experience should be remembered via an appropriate preference mechanism, and
returning visitors must not be forced through a long introductory animation
every time.

### 6. Consistency rules

Radically different designs must still preserve: name and professional
identity, accurate project descriptions, research facts, verified
achievements, education and experience details, external links, contact
information, accessibility and responsive behaviour. No experience may
contain different or exaggerated achievements, and none may fabricate metrics,
publications, credentials or project results because its design needs more
content.

### 7. Dependencies and gate

Implementation begins **only** after all of the following:

- [x] V2 visual foundation completed and approved (QA-passed baseline).
- [x] V3 motion experience layer completed and approved (final QA PASS;
      V05 documented non-blocking FAIL remains on record).
- [ ] Shared portfolio content architecture reviewed (see `docs/TODO.md`).
- [ ] Design/research phase presented and approved (moodboards, selector
      prototypes, routing and navigation behaviour, performance and
      accessibility evaluation).
- [ ] Explicit owner instruction to begin V4 implementation.

The first two gates being satisfied does **not** authorise implementation;
the remaining gates must also pass, and no V4 work begins during any other
milestone.

### 8. Development plan (when V4 is approved)

The Portfolio Manager coordinates specialists with explicit file ownership
and component contracts defined **before** parallel implementation; the
manager owns architecture, integration and visual consistency, and no agent
may independently duplicate shared portfolio data. Suggested agents:
Experience Selector Agent; Editorial Design Agent; Terminal Interaction
Agent; Scientific Lab Agent; Shared Content Architecture Agent; Motion and
Transition Agent; QA and Performance Agent. Prototypes are created and
visually approved **before** building all four experiences. THE FIELD
remains the existing primary experience (reused, not rebuilt); independent
experiences can be developed in parallel only after the shared data
architecture is agreed.

### 9. Performance and accessibility

Only the selected experience loads — never all four environments
simultaneously. Use lazy loading and route-level code splitting. Every
experience must be responsive (desktop, tablet, mobile), respect
reduced-motion preferences, provide an accessible static alternative, and
remain usable without WebGL — the selector must stay functional without
WebGL, its content must be accessible immediately (Sequence A never gates
interaction), and no visitor waits through a long mandatory introduction.
The selector must not become a performance bottleneck.

### 10. Acceptance criteria and required visual proof

V4 is complete only when: the root homepage presents the experience selector;
four genuinely distinct artistic experiences exist; all four consume the same
accurate content; projects and research stay consistent across experiences;
experience switching, direct URLs, browser history and visitor preferences
all work; desktop and mobile are polished; only necessary environments load;
and accessibility and reduced-motion support are maintained. The result must
not feel like four themes on one template — each experience should feel like a
separately art-directed website belonging to the same creative identity, and
switching between worlds must feel seamless.

Proof is by **screen recordings of the actual running application** (static
screenshots are not proof that interactions work): (1) initial selector
entrance, (2) hovering each portal, (3) entering each experience,
(4) Editorial typography/image choreography, (5) Terminal initialisation and
command interactions, (6) Lab animated visualisations, (7) switching between
experiences, (8) mobile selector interaction.

**THE FIELD is not just a portfolio website anymore. It is a collection of
ways to experience one person's work.**
