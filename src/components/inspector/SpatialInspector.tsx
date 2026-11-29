"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type KeyboardEvent } from "react";
import { SceneMount } from "@/components/scene";
import { KineticText } from "@/components/ui";
import { useField } from "@/components/field-provider";
import {
  DataUnavailable,
  EvidenceNetwork,
  KnowledgeEngine,
  ThermalEnvironment,
} from "@/components/research";
import { emitStationClear } from "@/components/research/instrumentMotion";
import { parallmCli } from "@/data/parallm";
import { quantizations } from "@/data/cheme";
import { documentedThermalDatasets, unavailableThermalSeries } from "@/data/thermal";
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
  const { setInspectorOpen, setActiveStation, setSelected } = useField();
  const pathname = usePathname();
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("overview");
  const [expanded, setExpanded] = useState(false);
  const [stageLabel, setStageLabel] = useState(project.stages[0].label);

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

  const close = () => {
    emitStationClear(project.slug);
    setInspectorOpen(false);
    setSelected(null);
    if (pathname !== "/research") router.push("/research");
  };

  const navigate = (slug: (typeof projects)[number]["slug"]) => {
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
        return <KnowledgeEngine onStageChange={setStageLabel} />;
      case "thermal-field":
        return <ThermalEnvironment onStageChange={setStageLabel} />;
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
              <h3 id="overview-tags">Topics</h3>
              <ul className={styles.tagList}>
                {project.tags.map((tag) => (
                  <li className={styles.tag} key={tag}>
                    {tag}
                  </li>
                ))}
              </ul>
            </section>
            <p className={styles.resultSource}>
              The instrument occupies the stage at left. Its dock carries the station identifier, the
              current stage and an expand control.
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
              <h3 id="method-stages">Documented stages</h3>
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
              <h3 id="method-tools">Tooling</h3>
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
                <h3 id="evidence-conditions">Plot integrity</h3>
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
              <h3 id="artifacts-tools">Tooling</h3>
              <ul className={styles.monospaceList}>
                {project.tools.map((tool) => (
                  <li key={tool}>{tool}</li>
                ))}
              </ul>
            </section>
            {project.slug === "parallm-pybamm" ? (
              <section aria-labelledby="artifacts-cli">
                <h3 id="artifacts-cli">Documented CLI commands</h3>
                <ul className={styles.monospaceList}>
                  {parallmCli.map((command) => (
                    <li key={command}>{command}</li>
                  ))}
                </ul>
              </section>
            ) : null}
            {project.slug === "cheme-llm" ? (
              <section aria-labelledby="artifacts-models">
                <h3 id="artifacts-models">Published GGUF builds</h3>
                <ul className={styles.monospaceList}>
                  {quantizations.map((item) => (
                    <li key={item.label}>
                      {item.label} — {item.size}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {project.slug === "battery-thermal" ? (
              <section aria-labelledby="artifacts-charts">
                <h3 id="artifacts-charts">Committed chart datasets</h3>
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
              <h3 id="artifacts-limits">Limitations</h3>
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
        <SceneMount className={styles.scene} />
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

        <div key={`${project.slug}-dock`} className={styles.dock} role="group" aria-label="Instrument dock">
          <span className={styles.dockId}>
            {project.index} / {project.station}
          </span>
          <span className={styles.dockDivider} aria-hidden="true" />
          <span className={styles.dockStage} title="Current documented stage">
            {stageLabel}
          </span>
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
            <h1>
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
