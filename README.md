# THE FIELD

**An immersive computational research instrument for Harshith Bhardwaz Kenkari.**

THE FIELD is a personal portfolio built as an experimental scientific installation rather than a conventional résumé site. Visitors enter an abstract measurement universe, inspect a monumental *Aperture Assembly*, and move through three research stations whose technical work is documented through a persistent spatial inspector.

Repository: <https://github.com/bruhpika-arch/the-field-portfolio>

---

## Contents

- [Design concept](#design-concept)
- [Technology stack](#technology-stack)
- [Setup](#setup)
- [Environment variables](#environment-variables)
- [Commands](#commands)
- [Architecture](#architecture)
- [Routes](#routes)
- [Research content and scientific integrity](#research-content-and-scientific-integrity)
- [Accessibility and performance](#accessibility-and-performance)
- [Multi-agent build](#multi-agent-build)
- [Roadmap](#roadmap)
- [Testing and delivery](#testing-and-delivery)

---

## Design concept

**Art direction:** *a monumental instrument suspended in a cold measurement universe.*

The authoritative visual contract is [`docs/ART_DIRECTION.md`](docs/ART_DIRECTION.md); the authoritative motion contract is [`docs/MOTION_DIRECTION.md`](docs/MOTION_DIRECTION.md). The site is an interactive installation: the Aperture Assembly is a dimensional, asymmetric piece of engineering — offset partial gimbal arcs, segmented calibration rings, an alloy truss, frosted measurement planes, a dark ceramic core and a precision probe — photographed with restrained three-point lighting in a near-empty void. The interface is a gallery label, not a dashboard overlay.

- **Environment** — a real-time living field: custom GLSL interference/flow, light filaments and optical sweeps, independent mechanical motion, pointer-proximity response and scroll-velocity energy, all inside a cold six-colour palette. Three visibly different research stations animate in distinct ways; nothing is a static wallpaper.
- **Navigation** — purposeful, damped and reversible camera choreography, direct section access and a quiet status band kept out of the canvas safe area. No game-like controls, no forced sequence, no scroll hijacking.
- **Composition** — the apparatus dominates; editorial typography and technical annotations occupy deliberately chosen negative space. No right-hand readout panel, no card-grid index, no opaque panel over the visualisation.
- **Palette** — Void `#0A1013`, Graphite `#182125`, Frost `#E6ECEB`, Alloy `#A9B9BC`, Glacier `#91BEB4`, Interference `#89849F`. Glacier marks active states only; no glow, neon, gradient or glass-card aesthetic.
- **Typography** — self-hosted Bodoni Moda (editorial), Inter Tight (interface) and IBM Plex Mono (measurements and annotations), with no runtime font service.
- **V3 motion layer** — ten staged, gated effects (`FX-01…FX-10`): liquid cursor reveal, six-waypoint 3D flythrough, object momentum, particle disintegration, genie distortion, battery specimen flip, hyperspace tunnel, iris clip reveals, station cylinder carousel and a first-visit-only swarm cursor construction. They are integrated into the journey, not shown as disconnected demos; `docs/V3_SPEC.md` is authoritative.

The visual language is original. It takes environmental storytelling and motion quality as inspiration, not layouts or source code from any existing site. The retired `harshithport.vercel.app` site was not used as a reference.

## Technology stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript 6 |
| Styling | CSS custom properties, CSS Modules, component styles (no utility framework) |
| 3D | Three.js 0.187, React Three Fiber 9, Drei 10 — procedural geometry, custom GLSL field/sweep materials and restrained lighting (no post-processing) |
| Motion | Ref-based `MotionBus` (pointer, scroll, energy, phase) plus a gated `effectBus` for V3 effects; GSAP for camera/scene beats, anime.js for interface type — never the same property |
| Charts | Apache ECharts 6 via `echarts-for-react` |
| Quality | ESLint 9 flat config, Vitest, Testing Library, manual accessibility audit (QA report) |
| Package manager | npm (single manager for the whole project) |

## Setup

Requires Node.js 22+ and npm.

```bash
git clone https://github.com/bruhpika-arch/the-field-portfolio.git
cd the-field-portfolio
npm install
cp .env.example .env.local   # optional; no secrets required
npm run dev
```

Open <http://localhost:3000>.

## Environment variables

No secrets are required to build or run this project. `.env.example` documents two optional public values:

| Variable | Purpose | Default |
|---|---|---|
| `NEXT_PUBLIC_CONTACT_EMAIL` | Published professional contact address | `harshithkenkary@gmail.com` |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for metadata, sitemap and robots | Vercel URL in production, `http://localhost:3000` locally |

Never commit `.env` files, credentials or private CV material.

## Commands

```bash
npm run dev        # development server
npm run build      # production build
npm run start      # serve the production build
npm run typecheck  # TypeScript, no emit
npm run lint       # ESLint
npm run test       # Vitest component tests
npm run check      # typecheck + lint + test + build
```

## Architecture

```
src/
  app/                 App Router routes, metadata, SEO endpoints, error/loading boundaries
  components/
    shell/             Header, lower rail, navigation index, calibration sequence, motion toggle
    ui/                Reusable primitives: reticle, panel, tabs, action, status, skip link
    scene/             Lazy 3D entry point, aperture assembly, fields, camera rig, fallbacks
    inspector/         58/42 spatial project inspector
    research/          Evidence network, knowledge engine, thermal environment, charts
    profile|contact/   Operator record and open channel
    field-provider.tsx Global instrument state (section, station, selection, motion)
  data/                Site identity and all research/project content
  hooks/               Media tier and reduced-motion detection
  lib/                 Shared tokens, scene budgets, utilities
  types/               Shared domain contracts
docs/                  Contracts, design tokens, scene architecture, research data, QA report
.opencode/agents/      Reusable manager and specialist agent definitions
```

The 3D scene is loaded through `next/dynamic` with `ssr:false` behind an error boundary and a capability check. Text content is always rendered as real DOM outside the canvas, so the site remains usable without WebGL, with reduced motion, or with JavaScript interactions unavailable.

See [`docs/CONTRACTS.md`](docs/CONTRACTS.md) for shared interfaces and path ownership, and [`docs/AGENT_DECISIONS.md`](docs/AGENT_DECISIONS.md) for recorded build decisions.

## Routes

| Route | Experience |
|---|---|
| `/` | V4 experience selector — choose THE FIELD, THE EDITORIAL, THE TERMINAL or THE LAB |
| `/field` | THE FIELD experience: main observation field and aperture assembly |
| `/editorial` | THE EDITORIAL experience: publication-style portfolio |
| `/terminal` | THE TERMINAL experience: working command-line portfolio |
| `/lab` | THE LAB experience: specimen bench with documented datasets |
| `/research` | Research station index with accessible list alternative |
| `/research/parallm-pybamm` | ParaLLM-PyBaMM spatial inspector |
| `/research/cheme-llm` | ChemE-LLM spatial inspector |
| `/research/battery-thermal` | Battery thermal modelling inspector |
| `/profile` | Operator record, print-ready web CV and downloadable PDF CV |
| `/contact` | Open channel / signal (verified contact links) |
| `/motion-lab` | Isolated FX-01–FX-10 approval prototypes (noindex; replay/reset, Normal/Reduced/Off modes, display fps readout) |

All routes work when loaded directly.

A sanitized PDF CV is available at `/cv/harshith-bhardwaz-kenkari-cv.pdf`, linked from `/profile`. It is
generated from the print stylesheet, not from the raw LaTeX source, and contains no private identifiers.
The source file is intentionally not committed.

## Research content and scientific integrity

Content is drawn from the owner's actual repositories and CV:

- [ParaLLM-PyBaMM](https://github.com/bruhpika/ParaLLM-PyBaMM) · [documentation](https://bruhpika.github.io/ParaLLM-PyBaMM/)
- [ChemEng_finetuning (ChemE-LLM)](https://github.com/bruhpika/ChemEng_finetuning) · [model weights](https://huggingface.co/bruhpika/cheme-phi3-GGUF)
- [Thermal_throttling_comparison](https://github.com/bruhpika/Thermal_throttling_comparison)
- [GitHub profile](https://github.com/bruhpika)

Rules applied throughout:

- No invented results, metrics, datasets, training statistics or research claims.
- PARALLM explicitly states **no experimental validation is claimed**; synthetic recovery is not experimental validation, and an optimisation result is not proof of identifiability. Its benchmark is shown with the exact evaluation caveat.
- ChemE-LLM is presented as documented architecture, not a live service connected to this website.
- Thermal graphs use only values documented in the repository. Where a time series or spatial field was not supplied, the interface shows a clearly labelled unavailable state instead of a decorative plot. The repository's placeholder DOI is omitted.
- Private CV identifiers (roll number, phone number, student email) are excluded.

Full sourcing notes are in [`docs/RESEARCH_DATA.md`](docs/RESEARCH_DATA.md).

## Accessibility and performance

- Semantic landmarks, heading hierarchy, skip link, keyboard navigation and visible focus states.
- `prefers-reduced-motion` support with a persistent **AUTO / NORMAL / REDUCED / OFF** setting; NORMAL is the default full-motion setting, AUTO follows OS changes live, REDUCED simplifies motion at the same final composition, and OFF is a static site with full navigation and no canvas.
- Native cursor restored on controls, links and text selection; all critical facts remain DOM text outside the canvas.
- Distinct desktop, tablet and mobile treatments; no hover-only essential content or scroll hijacking.
- Lazy 3D, one coordinated ambient frame ticker (paused when hidden/off-screen), adaptive DPR, capped effect budgets, simplified mobile tier, static WebGL fallback and route-level loading/error boundaries.
- ECharts views are accompanied by readable text values and legends.

## Security & post-quantum cryptography

The site is fully static: no accounts, cookies, API routes or secrets (the only
client storage is the motion preference and first-visit flags in `localStorage`).
Hardening lives in `next.config.ts` headers shipped on every route:

- **Content Security Policy** — `default-src 'self'` with locked
  `script-src`/`style-src`/`img-src`/`font-src`/`connect-src`/`worker-src`,
  `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`,
  `frame-ancestors 'none'`. External scripts additionally carry build-time
  **SRI (SHA-384)** integrity hashes. Nonce-based CSP was rejected: it forces
  dynamic rendering and disables static/CDN caching, and strict
  `script-src 'self'` alone blocks Next's inline flight-data scripts
  (verified in-browser), so the framework runtime keeps `'unsafe-inline'`
  while every external origin stays locked to `'self'`.
- **Transport & browser hardening** — HSTS (2 years, subdomains, preload),
  `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Cross-Origin-Opener-Policy: same-origin`, restrictive `Referrer-Policy`
  and `Permissions-Policy` (camera/microphone/geolocation/payment/USB off).
- **Dependencies** — `npm audit` clean (0 vulnerabilities).

**Post-quantum.** Transport is post-quantum at the platform edge: Vercel
negotiates hybrid `X25519MLKEM768` TLS 1.3 key exchange by default
(ML-KEM-768 / FIPS 203 combined with X25519) for clients that offer it, so
recorded traffic stays secure against future quantum attacks; HSTS pins
HTTPS. In the browser, `src/lib/post-quantum.ts` runs a real hybrid
**MLKEM768-X25519 + ChaCha20-Poly1305 envelope** via Web Crypto where
supported (ephemeral keys, nothing stored or transmitted), falling back to
X25519 + HKDF + AES-GCM with an honest classical label. Try it live in the
[Motion Lab](/motion-lab) post-quantum panel; round-trip and fingerprint
behaviour are covered by `tests/post-quantum.test.ts`.

## Multi-agent build

The redesign is coordinated by a Portfolio Manager (the main OpenCode session) with five specialist definitions in `.opencode/agents/portfolio/`: Creative Direction, 3D Environment, Research Visualisation, Interface & Interaction, and QA & Performance. The verified environment has OpenCode v2.4.2 with `opencode/hy4-flash-free` active; subagents inherit the configured model. The manager owns shared contracts and integration review, assigns exclusive file ownership, launches specialists directly, and QA reviews independently. See [`docs/AGENT_DECISIONS.md`](docs/AGENT_DECISIONS.md) for verified capability notes.

## Roadmap

V2 (visual foundation) and V3 (motion experience layer) are complete. **V4 — Multi-Experience Portfolio** is **PLANNED, not implemented**: an interactive experience selector at the root opening four independently art-directed experiences — THE FIELD (immersive WebGL), THE EDITORIAL (typographic editorial), THE TERMINAL (computational interface) and THE LAB (scientific/data-driven) — all consuming one shared content source (`src/data/`). The authoritative entry is [`docs/ROADMAP.md`](docs/ROADMAP.md) with the gated checklist in [`docs/TODO.md`](docs/TODO.md) and the architecture reservation in [`docs/CONTRACTS.md`](docs/CONTRACTS.md). Current routes above are unchanged; V4 implementation begins only after the shared content architecture is reviewed, a design phase is approved, and the owner explicitly instructs it.

## Testing and delivery

Run `npm run check` before committing. QA findings are recorded in [`docs/QA_REPORT.md`](docs/QA_REPORT.md). Motion is verified with recorded video and FFmpeg frame-difference measurements in [`docs/screenshots/motion/`](docs/screenshots/motion/) (V2) and [`docs/screenshots/v3-proof/`](docs/screenshots/v3-proof/) (V3, see `manifest.md`); static screenshots alone are not accepted as proof. Commits are grouped by feature area and the `main` branch is pushed to the public repository above without force-pushing.
