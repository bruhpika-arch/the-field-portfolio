# CONTENT_AUDIT — verified claim inventory

**Date:** 2026-12-14 · Sources: `src/data/*`, upstream raw READMEs (`bruhpika/ChemEng_finetuning`, `bruhpika/ParaLLM-PyBaMM` + `docs/BENCHMARK_RESULTS.md`, `bruhpika/Thermal_throttling_comparison`, all `main`), shipped CV PDF (`public/cv/…`, 1 page). Manager recomputed thermal Fo arithmetic independently.

Evidence classes: experimental / simulation / repo example / benchmark / published artefact / illustrative / unverified (CV-asserted) / unavailable.

## ParaLLM-PyBaMM (Station 01)

| Claim | Class | Verdict |
|---|---|---|
| "Provenance-grounded parameter assembly for PyBaMM"; display title ParaLLM-PyBaMM | published artefact | ✅ verbatim upstream; renaming disclosed |
| LLM = evidence interpreter/orchestrator; numeric paths deterministic; never oracle for constants | repo-documented design | ✅ verbatim |
| "No experimental validation is claimed" (all surfaces) | — | ✅ upstream explicit |
| BM25 full-store OR probe-based oracle-located path; extraction = value/unit/quote/locator/conditions; deterministic no-invention checks | repo-documented design | ✅; upstream adds Laue-2021 real-paper abstention (omitted — add as limitation) |
| V2.1 hand-set rubric, fired rules recorded, no learned weights | in-progress design | ✅ correctly caveated as not released result |
| V2.2 nine-field dossier, JSON+Markdown, human gate, approved-only export (empty without gate) | repo-documented design | ✅ verbatim |
| V2.3 CALIBRATE/FIX/MEASURE from P2/FIM/Sobol; "optimization ≠ identifiability" | simulation-derived | ✅ |
| V2.4 synthetic validation on mismatched data; "synthetic recovery ≠ experimental validation" | simulation (synthetic) | ✅ (upstream RMSE 4.4→1.1 mV not displayed — conservative, keep) |
| **Benchmark 37 items / 6 docs / oracle arm 94.6% value, 92.8% provenance** | benchmark (oracle-located) | ⚠️ **P1 selective**: upstream 0.946±0.022 / 0.928±0.026 (all-37, 3 repeats); ±260-char answer-centred probe window; model `mimo-v2.6-flash` temp 0; splits 8 dev/29 eval (eval-29: 95.3/92.9); **real-BM25 LLM arm 0.573±0.037 / 0.605±0.012** absent; upstream warns "must not be read as real-retrieval performance". Fix: add ±, basis, probe-window + BM25-arm caveats |
| Released v0.1.0-beta.1, v0.2 in progress | published artefact | ⚠️ **Stale (P2)**: upstream HEAD = v0.2.0b1 current, v0.3 milestones integrated; **V2.5 formally closed 2026-12-13, exit criterion unmet (0.398/0.067 vs ≥0.5/0.000)**; V2.6 hard-gated on that criterion. "V2.6 not started" remains true |
| No public example parameter name/unit → Unavailable | unavailable | ✅ consistent upstream |
| CLI groups | published artefact | ✅ matches upstream |

## ChemE-LLM (Station 02)

| Claim | Class | Verdict |
|---|---|---|
| Enterprise-grade assistant for DWSIM + MATLAB; Phase 5 complete | published artefact | ✅ badge + table upstream |
| Track A PDF/HTML, Track B media/video; Blackboard + agents + key-cycler | architecture | ✅ verbatim |
| SFT ~5,300 synthetic QA; QLoRA Phi-3-mini; ChromaDB + all-MiniLM-L6-v2; FastAPI+Next.js | published artefact | ✅ verbatim (repo-asserted; no artifacts inspected) |
| **763 validated chunks (DWSIM 296, MATLAB 461+)** | published count | ✅ upstream ×3 (badge, diagram, Phase-2 row) |
| **774 Domain Chunks** | published count | ✅ upstream ×1 (quickstart comment). Δ=11 unexplained; 296+461=757 so "461+" (≥461; 763−296=467) is the only possible reconciliation, unprovable. **UNRESOLVED — portfolio correctly asserts no resolution; keep both figures with caveat** |
| GGUF Q4_K_M 2.40 / Q5_K_M 2.76 / Q8_0 4.06 / F16 7.64 GB | published artefact | ✅ README tier table (HF page itself not fetched) |
| No query example → placeholder; site connects to no live LLM | unavailable | ✅ correct restraint |

## Battery thermal modelling (Station 03)

| Claim | Class | Verdict |
|---|---|---|
| NTGK + EFDM, 1D transverse, 8mm slab, ohmic+irreversible+entropic, convective BC | simulation (model) | ✅ verbatim |
| Si-C α≈2.38e-6, Cp 900, k 4.5 · Graphite α≈3.24e-6, Cp 700, k 5.0 | documented inputs | ✅ exact (SVG callouts lack units — P3) |
| N=20, dz=0.4211mm, dt=0.001892s, **Fo=0.4** | simulation setup | ⚠️ **P2 arithmetic**: recomputed Fo = α·dt/dz² = **0.0254 (Si-C) / 0.0346 (graphite)**; dt for 0.4 would be 0.0298/0.0219s; both-materials-0.4000 impossible at shared dt. Inherited upstream inconsistency; ≤0.5 stability holds either way. Fix: label as documented-with-inconsistency, show recomputed Fo |
| 100W, I=10A, R≈0.05Ω → q_ohm=5W, ~7W total, q_nominal=100,000 W/m³ | simulation inputs | ✅ (upstream "EIS-measured at elevated SOC" qualifier dropped — P3) |
| **Throttle examples 72.34s/45.01°C (Si-C), 58.12s/45.03°C (graphite) @ h=2.5** | **repo example — NOT experimental** | ✅ verbatim; correctly labelled on every surface |
| 45°C threshold | control parameter | ✅ (43°C OFF / dead-band omitted — conservative) |
| **"h ≥ 6.0 forced airflow/vapour chamber"** | simulation scenarios | ⚠️ **P2 conflation**: upstream table 6.0 = mixed convection/partial spreading; 12.0 = forced/vapour chamber. Portfolio follows upstream prose. Fix labels to match table; keep "no onset published" |
| No T–t series / spatial field / forced onset → unavailable, not drawn | unavailable | ✅ correct |
| DOI placeholder `zenodo.XXXXX` omitted | — | ✅ verified placeholder upstream |
| Battery Aging Jul 2026–present (separate) | unverified (CV-asserted) | ⚠️ **P2**: absent from thermal repo and shipped CV text layer. Keep segregated + caveat; do not merge into this station |
| Contour bands from documented/max ratios | illustrative | ⚠️ basis string never rendered (Lab L-2) — remove contours or render basis |

## Profile / identity

| Claim | Class | Verdict |
|---|---|---|
| B.Tech ChemEng NIT Warangal 2024–2028, CGPA 8.37 | CV-asserted | ✅ matches shipped CV; single source `profile.ts` — identical on all surfaces |
| Anthropic AI Fluency 2026; capabilities; interests | CV-asserted | ✅ matches shipped CV |
| **RINL MAY 2026 — JUN 2026** (CO & CCP, Vizag) | CV-asserted | ✅ matches shipped CV ("May 2026–Jun 2026"); identical string everywhere (Profile/Editorial/Terminal/WebCV). **No cross-surface conflict.** Lab doesn't render experience (absence, not discrepancy) |
| MNIT Jaipur JUN–JUL 2025 OLTARIS GCR, Al vs water | simulation via CV | ✅ matches CV; no numbers shown to falsify |
| Surname "Kenkari" (portfolio) vs "Kenkary" (ParaLLM README author; email local-part) | identity | ⚠️ P3 unresolved upstream conflict; portfolio internally consistent. Do not change without owner confirmation |
| `docs/RESEARCH_DATA.md` ↔ `src/data` | — | ✅ no numeric drift; both share C-1/C-2/C-4 lags |

## Unresolved (explicitly not guessed)

1. ChemE correct chunk count 763 vs 774; exact MATLAB count behind "461+".
2. Battery Aging project existence/details (no inspectable source).
3. Legal surname spelling.
4. HF GGUF listing (README-verified only); benchmark reproducibility (reported figures, not recomputed); thermal console outputs (transcription-verified, code not executed).
5. All CV facts verified only for internal consistency + shipped 1-page CV (which lacks benchmark/763/aging text — fuller CV presumably off-repo).
