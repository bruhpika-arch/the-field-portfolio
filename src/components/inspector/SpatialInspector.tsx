"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { SceneMount } from "@/components/scene";
import { KineticText } from "@/components/ui";
import { SceneGate } from "@/components/shell";
import { useField } from "@/components/field-provider";
import {
  DataUnavailable,
  EvidenceNetwork,
  KnowledgeEngine,
  ThermalEnvironment,
} from "@/components/research";
import {
  dispatchTravelEffects,
  useEffectTimeline,
  useAnimatedMotion,
} from "@/components/research/effectEvents";
import { emitStationClear } from "@/components/research/instrumentMotion";
import { parallmCli } from "@/data/parallm";
import { quantizations } from "@/data/cheme";
import {
  documentedThermalDatasets,
  thermalGeometryAnnotations,
  unavailableThermalSeries,
} from "@/data/thermal";
import { projects } from "@/data/projects";
import type { Project } from "@/types";
import styles from "./SpatialInspector.module.css";

type TabId = "overview" | "method" | "evidence" | "results" | "artifacts";

const tabs: { id: TabId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "method", label: "Method" },
  { id: "evidence", label: "Evidence" },
  { id: "results", label: "Results" },
  { id: "artifacts", label: "Artifacts" },
];

/**
 * Split inspector: 58% instrument scene / 42% editorial reading side at
 * desktop. The scene keeps its full area; a compact dock sits on its lower
 * edge. Only the active tab panel is mounted, so no hidden chart tree is
 * disposed during a render.
 */
export function SpatialInspector({ project }: { project: Project }) {
  const { setInspectorOpen, setActiveStation, setSelected, effectBus } = useField();
  const animated = useAnimatedMotion();
  const pathname = usePathname();
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("overview");
  const [expanded, setExpanded] = useState(false);
  const [stageLabel, setStageLabel] = useState(project.stages[0].label);
  const [momentum, setMomentum] = useState<-15 | 0 | 15>(0);
  const [momentumStatus, setMomentumStatus] = useState("REST");
  const [momentumDetail, setMomentumDetail] = useState("Rest — no inertia");
  const [exploded, setExploded] = useState(false);
  const [flipStatus, setFlipStatus] = useState("Layers assembled");
  const [flipDockStatus, setFlipDockStatus] = useState("ASSEMBLED");
  const timeline = useEffectTimeline();
  const titleRef = useRef<HTMLHeadingElement>(null);
  /** Set by the footer links before navigating; consumed when the new
   *  slug commits, so focus lands on the new station title (F-02). */
  const focusTitleOnSlugChangeRef = useRef(false);

  /**
   * Project identity is derived state: reset the reading UI during render when
   * the route changes to a different station, rather than in a cascading
   * effect. React re-runs the render immediately with the reset values.
   */
  const [projectKey, setProjectKey] = useState(project.slug);
  if (projectKey !== project.slug) {
    setProjectKey(project.slug);
    setTab("overview");
    setExpanded(false);
    setMomentum(0);
    setMomentumStatus("REST");
    setMomentumDetail("Rest — no inertia");
    setExploded(false);
    setFlipStatus("Layers assembled");
    setFlipDockStatus("ASSEMBLED");
  }

  const position = projects.findIndex((item) => item.slug === project.slug);
  const previous = projects[(position - 1 + projects.length) % projects.length];
  const next = projects[(position + 1) % projects.length];

  /** Context/field state is an external system: synchronise it off-render. */
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setInspectorOpen(true);
    });
    return () => {
      cancelled = true;
    };
  }, [project.slug, setInspectorOpen]);

  // Route changes and unmount end every advisory effect still on stage.
  useEffect(() => {
    timeline.reset();
  }, [project.slug, timeline]);

  /** Footer-initiated slug change: move focus to the new station title so
   *  keyboard and screen-reader users land at the top of the new reading
   *  panel instead of on a detached footer link. */
  useEffect(() => {
    if (!focusTitleOnSlugChangeRef.current) return;
    focusTitleOnSlugChangeRef.current = false;
    titleRef.current?.focus({ preventScroll: false });
  }, [project.slug]);

  /** Advisory exit travel with a clean, single-hero handoff. */
  const dispatchExit = (from: number, to: number) => {
    dispatchTravelEffects(
      timeline,
      Math.abs(to - from),
      animated,
      effectBus.signals.active === "flythrough",
    );
  };

  /** FX-03 DOM mirror. Reduced/OFF write the committed rest state at once. */
  const rotate = (degrees: -15 | 0 | 15) => {
    const next = animated ? degrees : 0;
    timeline.reset();
    setMomentum(next);
    setMomentumStatus(next === 0 ? "REST" : `${next > 0 ? "+" : ""}${next}°`);
    setMomentumDetail(
      next === 0 ? "Rest — no inertia" : `Rotated ${next > 0 ? "+" : ""}${next}° — settling`,
    );
    timeline.start("momentum", next);
    if (!animated) {
      timeline.end("momentum", next);
      return;
    }
    timeline.after(900, () => timeline.end("momentum", next));
  };

  /** FX-06 dock control. The reading-side layer brief and every Data
      unavailable state stay mounted while the illustrative plates separate. */
  const toggleExplode = () => {
    const next = !exploded;
    timeline.reset();
    setExploded(next);
    effectBus.trigger("flip", next ? 1 : 0);
    timeline.start("flip", next ? 1 : 0);
    setFlipStatus(next ? "Exploded — documented layers shown" : "Layers assembled");
    setFlipDockStatus(next ? "EXPLODED" : "ASSEMBLED");
    if (!animated) {
      timeline.end("flip", next ? 1 : 0);
      return;
    }
    timeline.after(900, () => timeline.end("flip", next ? 1 : 0));
  };

  const close = () => {
    const exitSlug = project.slug;
    emitStationClear(project.slug);
    timeline.reset();
    timeline.start("genie");
    timeline.end("genie");
    setInspectorOpen(false);
    setSelected(null);
    if (pathname !== "/research") router.push("/research");
    // Focus return: this component unmounts on the way to the index, so
    // poll briefly for the committed route, then land on this station's
    // own link there (falling back to the layout <main>) instead of
    // dropping focus on <body>.
    let attempts = 0;
    const attemptFocusReturn = () => {
      attempts += 1;
      if (window.location.pathname !== "/research" && attempts < 20) {
        window.setTimeout(attemptFocusReturn, 100);
        return;
      }
      const stationLink = document.querySelector<HTMLElement>(`a[href="/research/${exitSlug}"]`);
      const target = stationLink ?? document.getElementById("main-content");
      if (target) {
        target.focus({ preventScroll: false });
        return;
      }
      if (attempts < 20) window.setTimeout(attemptFocusReturn, 100);
    };
    window.setTimeout(attemptFocusReturn, 50);
  };

  const navigate = (slug: (typeof projects)[number]["slug"]) => {
    focusTitleOnSlugChangeRef.current = true;
    const from = projects.findIndex((item) => item.slug === project.slug);
    const to = projects.findIndex((item) => item.slug === slug);
    dispatchExit(from, to);
    // FX-09 integrated beat: mirror the destination facet into the shared
    // bus so the canvas cylinder snaps it front during the travel handoff.
    if (to >= 0) effectBus.setCarouselIndex(to);
    setActiveStation(slug);
    setInspectorOpen(true);
    setExpanded(false);
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, id: TabId) => {
    const index = tabs.findIndex((item) => item.id === id);
    let target: TabId | null = null;
    if (event.key === "ArrowRight") target = tabs[(index + 1) % tabs.length].id;
    if (event.key === "ArrowLeft") target = tabs[(index - 1 + tabs.length) % tabs.length].id;
    if (event.key === "Home") target = tabs[0].id;
    if (event.key === "End") target = tabs[tabs.length - 1].id;
    if (target) {
      event.preventDefault();
      setTab(target);
      document.getElementById(`inspector-tab-${target}`)?.focus();
    }
  };

  const instrument = (() => {
    switch (project.visualizer) {
      case "evidence-network":
        return <EvidenceNetwork onStageChange={setStageLabel} />;
      case "knowledge-engine":
        return <KnowledgeEngine rotation={momentum} onStageChange={setStageLabel} />;
      case "thermal-field":
        return <ThermalEnvironment exploded={exploded} onStageChange={setStageLabel} />;
    }
  })();

  const renderPanel = (id: TabId) => {
    switch (id) {
      case "overview":
        return (
          <div className={styles.tabPanel}>
            <p className={styles.lede}>{project.subtitle}</p>
            {project.overview.map((paragraph) => (
              <p className={styles.prose} key={paragraph}>
                {paragraph}
              </p>
            ))}
            <section aria-labelledby="overview-tags">
              <h2 id="overview-tags">Topics</h2>
              <ul className={styles.tagList}>
                {project.tags.map((tag) => (
                  <li className={styles.tag} key={tag}>
                    {tag}
                  </li>
                ))}
              </ul>
            </section>
            <p className={styles.resultSource}>
              The instrument occupies the stage shown with this reading panel. Its dock carries the
              station identifier, the current stage and an expand control.
            </p>
          </div>
        );
      case "method":
        return (
          <div className={styles.tabPanel}>
            {project.methodology.map((paragraph) => (
              <p className={styles.prose} key={paragraph}>
                {paragraph}
              </p>
            ))}
            <section aria-labelledby="method-stages">
              <h2 id="method-stages">Documented stages</h2>
              {project.stages.map((stage) => (
                <article className={styles.stageEntry} key={stage.id}>
                  <p className={styles.stageEntryLabel}>{stage.label}</p>
                  <p className={styles.prose}>{stage.purpose}</p>
                  {stage.implementation ? <p className={styles.prose}>{stage.implementation}</p> : null}
                  {stage.technologies ? (
                    <ul className={styles.tagList}>
                      {stage.technologies.map((technology) => (
                        <li className={styles.tag} key={technology}>
                          {technology}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {stage.evidence ? <p className={styles.resultSource}>Evidence: {stage.evidence}</p> : null}
                  {stage.caveat ? <p className={styles.stageEntryCaveat}>Caveat: {stage.caveat}</p> : null}
                </article>
              ))}
            </section>
            <section aria-labelledby="method-tools">
              <h2 id="method-tools">Tooling</h2>
              <ul className={styles.tagList}>
                {project.tools.map((tool) => (
                  <li className={styles.tag} key={tool}>
                    {tool}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        );
      case "evidence":
        return (
          <div className={styles.tabPanel}>
            <p className={styles.resultSource}>Status: {project.dataProvenance.status}</p>
            <p className={styles.prose}>{project.dataProvenance.note}</p>
            {project.dataProvenance.sourceUrl ? (
              <p>
                <a className={styles.link} href={project.dataProvenance.sourceUrl} rel="noreferrer">
                  Primary source
                </a>
              </p>
            ) : null}
            {project.slug === "battery-thermal" ? (
              <section aria-labelledby="evidence-conditions">
                <h2 id="evidence-conditions">Plot integrity</h2>
                <p className={styles.prose}>
                  Only documented material properties and documented example console values are plotted.
                  The following series were not supplied and are shown as unavailable in the instrument:
                </p>
                {unavailableThermalSeries.map((item) => (
                  <DataUnavailable key={item.id} title={item.title} reason={item.reason} compact />
                ))}
              </section>
            ) : null}
            {project.slug === "cheme-llm" ? (
              <p className={styles.stageEntryCaveat}>
                Chunk counts differ inside the README; both are recorded and no resolution is asserted.
              </p>
            ) : null}
            {project.slug === "parallm-pybamm" ? (
              <p className={styles.stageEntryCaveat}>
                Benchmark evaluation used supplied evidence windows, not end-to-end retrieval. No
                experimental validation is claimed.
              </p>
            ) : null}
          </div>
        );
      case "results":
        return (
          <div className={styles.tabPanel}>
            {project.results.map((result) => (
              <article className={styles.resultCard} key={result.statement}>
                <p className={styles.prose}>{result.statement}</p>
                <p className={styles.resultSource}>Source: {result.source}</p>
                {result.caveat ? <p className={styles.resultCaveat}>Caveat: {result.caveat}</p> : null}
              </article>
            ))}
            <p className={styles.resultSource}>
              Charts are drawn only from committed, provenance-bearing datasets.
            </p>
          </div>
        );
      case "artifacts":
        return (
          <div className={styles.tabPanel}>
            <ul className={styles.linkList}>
              {project.links.map((link) => (
                <li key={link.href}>
                  <a className={styles.link} href={link.href} target="_blank" rel="noreferrer">
                    {link.label} — {link.href}
                  </a>
                </li>
              ))}
            </ul>
            <section aria-labelledby="artifacts-tools">
              <h2 id="artifacts-tools">Tooling</h2>
              <ul className={styles.monospaceList}>
                {project.tools.map((tool) => (
                  <li key={tool}>{tool}</li>
                ))}
              </ul>
            </section>
            {project.slug === "parallm-pybamm" ? (
              <section aria-labelledby="artifacts-cli">
                <h2 id="artifacts-cli">Documented CLI commands</h2>
                <ul className={styles.monospaceList}>
                  {parallmCli.map((command) => (
                    <li key={command}>{command}</li>
                  ))}
                </ul>
              </section>
            ) : null}
            {project.slug === "cheme-llm" ? (
              <section aria-labelledby="artifacts-models">
                <h2 id="artifacts-models">Published GGUF builds</h2>
                <ul className={styles.monospaceList}>
                  {quantizations.map((item) => (
                    <li key={item.label}>
                      {item.label} — {item.size} ({item.source})
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {project.slug === "battery-thermal" ? (
              <section aria-labelledby="artifacts-charts">
                <h2 id="artifacts-charts">Committed chart datasets</h2>
                <ul className={styles.monospaceList}>
                  {documentedThermalDatasets.map((dataset) => (
                    <li key={dataset.id}>
                      {dataset.title} — {dataset.provenance}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <section aria-labelledby="artifacts-limits">
              <h2 id="artifacts-limits">Limitations</h2>
              <ul className={styles.monospaceList}>
                {project.limitations.map((limitation) => (
                  <li key={limitation}>{limitation}</li>
                ))}
              </ul>
            </section>
          </div>
        );
    }
  };

  return (
    <section className={styles.inspector} aria-label={`${project.title} inspector`}>
      <div className={styles.stage}>
        <SceneGate>
          <SceneMount className={styles.scene} />
        </SceneGate>
        <div className={styles.stageKicker} aria-hidden="true">
          Instrument / {project.visualizer}
        </div>

        <div
          key={project.slug}
          className={`${styles.instrument} ${expanded ? styles.instrumentExpanded : ""}`}
          role="group"
          aria-label="Interactive visual instrument"
        >
          {instrument}
        </div>

        <div
          key={`${project.slug}-dock`}
          className={`${styles.dock} ${
            project.visualizer !== "evidence-network" ? styles.dockWithEffects : ""
          }`}
          role="group"
          aria-label="Instrument dock"
        >
          <span className={styles.dockId}>
            {project.index} / {project.station}
          </span>
          <span className={styles.dockDivider} aria-hidden="true" />
          <span className={styles.dockStage} title="Current documented stage">
            {stageLabel}
          </span>
          {project.visualizer === "knowledge-engine" ? (
            <div className={styles.dockEffects} role="group" aria-label="Momentum controls">
              <button type="button" className={styles.effectButton} onClick={() => rotate(-15)}>
                ROTATE −15°
              </button>
              <button type="button" className={styles.effectButton} onClick={() => rotate(15)}>
                ROTATE +15°
              </button>
              <button type="button" className={styles.effectButton} onClick={() => rotate(0)}>
                REST
              </button>
              <span className={styles.effectStatus} role="status" aria-live="polite">
                {momentumStatus}
                <span className={styles.srOnly}> — {momentumDetail}</span>
              </span>
            </div>
          ) : null}
          {project.visualizer === "thermal-field" ? (
            <div className={styles.dockEffects} role="group" aria-label="Specimen view control">
              <button
                type="button"
                className={styles.effectButton}
                aria-pressed={exploded}
                onClick={toggleExplode}
              >
                VIEW / EXPLODE
              </button>
              <span className={styles.effectStatus} role="status" aria-live="polite">
                {flipDockStatus}
                <span className={styles.srOnly}> — {flipStatus}</span>
              </span>
            </div>
          ) : null}
          <button
            type="button"
            className={styles.expandButton}
            aria-pressed={expanded}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? "Collapse" : "Expand"}
          </button>
        </div>
      </div>

      <aside key={project.slug} className={styles.panel} aria-label="Reading panel">
        <header className={styles.panelHeader}>
          <div className={styles.panelHeaderText}>
            <span className={styles.panelMeta}>
              Station {project.index} / {project.station}
            </span>
            <h1 ref={titleRef} tabIndex={-1}>
              <KineticText as="span" text={project.title} reveal delay={180} />
            </h1>
            <p className={styles.summary}>{project.subtitle}</p>
          </div>
          <button type="button" className={styles.closeButton} onClick={close} aria-label="Close inspector">
            ×
          </button>
        </header>

        <div className={styles.tabs} role="tablist" aria-label="Reading sections">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              id={`inspector-tab-${item.id}`}
              className={`${styles.tab} ${tab === item.id ? styles.tabActive : ""}`}
              role="tab"
              aria-selected={tab === item.id}
              aria-controls={`inspector-panel-${item.id}`}
              tabIndex={tab === item.id ? 0 : -1}
              onClick={() => setTab(item.id)}
              onKeyDown={(event) => onTabKeyDown(event, item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {project.visualizer === "thermal-field" ? (
          <section className={styles.layerBrief} aria-label="Documented cross-section layers">
            <span className={styles.layerKicker}>Documented cross-section layers</span>
            <ol className={styles.layerList}>
              <li>{thermalGeometryAnnotations.slab}</li>
              <li>
                {thermalGeometryAnnotations.nodes} · {thermalGeometryAnnotations.spacing}
              </li>
              <li>{thermalGeometryAnnotations.fourier}</li>
              <li>{thermalGeometryAnnotations.threshold}</li>
            </ol>
            <p className={styles.layerNote}>{thermalGeometryAnnotations.illustrativeNote}</p>
            <DataUnavailable
              title={unavailableThermalSeries[1].title}
              reason={unavailableThermalSeries[1].reason}
              compact
            />
            <p className={styles.layerStatus} role="status" aria-live="polite">
              {flipStatus}
            </p>
          </section>
        ) : null}

        <div className={styles.panelScroll}>
          <div
            key={tab}
            id={`inspector-panel-${tab}`}
            role="tabpanel"
            aria-labelledby={`inspector-tab-${tab}`}
            tabIndex={0}
          >
            {renderPanel(tab)}
          </div>
        </div>

        <footer className={styles.panelFooter}>
          <div className={styles.navGroup}>
            <Link
              className={styles.navButton}
              href={`/research/${previous.slug}`}
              onClick={() => navigate(previous.slug)}
              aria-label={`Previous project: ${previous.title}`}
            >
              ← Previous
            </Link>
            <Link
              className={styles.navButton}
              href="/research"
              onClick={() => setInspectorOpen(false)}
            >
              Index
            </Link>
            <Link
              className={styles.navButton}
              href={`/research/${next.slug}`}
              onClick={() => navigate(next.slug)}
              aria-label={`Next project: ${next.title}`}
            >
              Next →
            </Link>
          </div>
        </footer>
      </aside>
    </section>
  );
}
