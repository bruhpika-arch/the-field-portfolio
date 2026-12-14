"use client";

// The installed echarts 6.1 build does not expose subpath declarations to
// TypeScript's bundler resolution in this repo, so the four modular imports
// below are ignored for types only; the chart instance used here is typed
// structurally (ThermalChartInstance) and registered explicitly at runtime.
// @ts-expect-error -- echarts/core subpath declarations are unresolved in this install
import * as echarts from "echarts/core";
// @ts-expect-error -- echarts/charts subpath declarations are unresolved in this install
import { BarChart } from "echarts/charts";
// @ts-expect-error -- echarts/components subpath declarations are unresolved in this install
import { GridComponent, TooltipComponent } from "echarts/components";
// @ts-expect-error -- echarts/renderers subpath declarations are unresolved in this install
import { SVGRenderer } from "echarts/renderers";
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { tokens } from "@/lib/tokens";
import type { ThermalBarDataset } from "@/data/thermal";
import { DataUnavailable } from "./DataUnavailable";
import styles from "./research.module.css";

echarts.use([BarChart, GridComponent, TooltipComponent, SVGRenderer]);

type TooltipParam = { name?: string; value?: number | string };

type ChartState = "pending" | "ready" | "failed";

interface ThermalChartInstance {
  setOption(option: unknown): void;
  resize(): void;
  dispose(): void;
}

/** Small local error boundary: a render failure in the chart surface shows
 *  the compact failure note instead of taking the whole instrument down.
 *  The data table lives outside this boundary and always remains. */
class ThermalChartErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // The fallback (failure note) is rendered; the table below is unaffected.
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

/** Trigger the bounded mount after this delay if nothing else fires first. */
const CHART_MOUNT_DELAY_MS = 600;
/** Upper bound for the whole pending → ready transition. */
const CHART_READY_DEADLINE_MS = 6000;

/** Smallest 1/2/5 × 10ⁿ value that covers `max` (fixed per dataset). */
function niceCeil(max: number): number {
  if (!Number.isFinite(max) || max <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(max));
  const normalized = max / magnitude;
  const nice = [1, 2, 5, 10].find((step) => normalized <= step) ?? 10;
  return nice * magnitude;
}

/** Unit for bar labels: the documented unit without its "(approx.)" tail. */
function shortUnit(unit: string): string {
  return unit.replace(/\s*\(approx\.\)\s*$/i, "").trim() || unit;
}

/** Synchronous initial reduced-motion read, so the very first chart option
 *  already honours the OS preference instead of animating then correcting. */
function prefersReducedMotionOnMount(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export interface ThermalChartProps {
  dataset: ThermalBarDataset;
  /** Limit the plotted rows; omit to plot every documented series. */
  labels?: string[];
  height?: number;
}

/**
 * Bar chart rendered strictly from a committed, provenance-bearing dataset.
 * A data table is always present as a text alternative.
 *
 * Mounting is a bounded state machine (pending → ready | failed): the chart
 * initialises on whichever comes first — IntersectionObserver entry, a
 * 600 ms timer, or the tab becoming visible again (rAF is paused in hidden
 * tabs, so it is never relied on). If initialisation throws or the chart is
 * not ready within ~6 s, the pending surface is replaced by a compact
 * failure note; the documented-values table remains either way.
 */
export function ThermalChart({ dataset, labels, height = 210 }: ThermalChartProps) {
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotionOnMount);
  const [chartState, setChartState] = useState<ChartState>("pending");

  const hostRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<ThermalChartInstance | null>(null);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  const rows = useMemo(
    () =>
      labels
        ? dataset.series.filter((row) => labels.includes(row.label))
        : dataset.series,
    [dataset.series, labels],
  );

  // Fixed axis ceiling from the FULL dataset, so a material filter can never
  // rescale the axis and make a smaller bar fill the plot.
  const yAxisMax = useMemo(
    () => niceCeil(Math.max(0, ...dataset.series.map((row) => row.value))),
    [dataset.series],
  );
  const labelUnit = useMemo(() => shortUnit(dataset.unit), [dataset.unit]);

  const option = useMemo(
    () => ({
      backgroundColor: "transparent",
      animation: !reducedMotion,
      grid: { left: 72, right: 18, top: 26, bottom: 42 },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (params: unknown) => {
          const items = (Array.isArray(params) ? params : [params]) as TooltipParam[];
          return items
            .map((item) => `${item.name ?? ""}: ${item.value ?? ""} ${dataset.unit}`)
            .join("<br/>");
        },
      },
      xAxis: {
        type: "category",
        data: rows.map((row) => row.label),
        axisLine: { lineStyle: { color: tokens.alloy } },
        axisTick: { show: false },
        axisLabel: { color: tokens.frost, fontSize: 11 },
        name: "Material",
        nameLocation: "middle",
        nameGap: 28,
        nameTextStyle: { color: tokens.alloy, fontSize: 10 },
      },
      yAxis: {
        type: "value",
        max: yAxisMax,
        name: dataset.unit,
        nameTextStyle: { color: tokens.alloy, fontSize: 10, align: "left" },
        axisLine: { show: true, lineStyle: { color: tokens.alloy } },
        axisLabel: { color: tokens.frost, fontSize: 11 },
        splitLine: { lineStyle: { color: tokens.alloy, opacity: 0.35, width: 1 } },
      },
      series: [
        {
          type: "bar",
          name: dataset.title,
          barMaxWidth: 56,
          data: rows.map((row) => row.value),
          itemStyle: { color: tokens.glacier },
          label: {
            show: true,
            position: "top",
            color: tokens.frost,
            fontSize: 11,
            formatter: (params: TooltipParam) => `${params.value ?? ""} ${labelUnit}`,
          },
        },
      ],
    }),
    [dataset.title, dataset.unit, labelUnit, reducedMotion, rows, yAxisMax],
  );

  const optionRef = useRef(option);

  // Keep the live instance (if any) in sync with dataset/filter/motion changes.
  useEffect(() => {
    optionRef.current = option;
    const chart = chartRef.current;
    if (chart) {
      try {
        chart.setOption(option);
      } catch {
        queueMicrotask(() => setChartState("failed"));
      }
    }
  }, [option]);

  // Bounded pending → ready | failed mount. Runs once per mount.
  useEffect(() => {
    let cancelled = false;
    let triggered = false;
    let observer: IntersectionObserver | null = null;

    const fail = () => {
      if (cancelled) return;
      try {
        chartRef.current?.dispose();
      } catch {
        // Nothing live to dispose; the failure note below is the surface.
      }
      chartRef.current = null;
      setChartState("failed");
    };

    const deadline = window.setTimeout(() => {
      if (!cancelled) {
        setChartState((previous) => (previous === "ready" ? previous : "failed"));
        if (chartRef.current) {
          try {
            chartRef.current.dispose();
          } catch {
            // Already covered by the failed state above.
          }
          chartRef.current = null;
        }
      }
    }, CHART_READY_DEADLINE_MS);

    const attemptInit = () => {
      if (triggered || cancelled) return;
      triggered = true;
      const container = mountRef.current;
      if (!container) {
        fail();
        return;
      }
      try {
        const chart = echarts.init(container, null, { renderer: "svg" }) as unknown as ThermalChartInstance;
        chartRef.current = chart;
        container.querySelector("svg")?.setAttribute("aria-hidden", "true");
        chart.setOption(optionRef.current);
        container.querySelector("svg")?.setAttribute("aria-hidden", "true");
        window.clearTimeout(deadline);
        if (!cancelled) setChartState("ready");
      } catch {
        fail();
      }
    };

    const timer = window.setTimeout(attemptInit, CHART_MOUNT_DELAY_MS);

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") attemptInit();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    if (typeof IntersectionObserver === "function" && hostRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) attemptInit();
        },
        { threshold: 0 },
      );
      observer.observe(hostRef.current);
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.clearTimeout(deadline);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      try {
        chartRef.current?.dispose();
      } catch {
        // Unmount disposal is best-effort; ECharts owns its DOM node.
      }
      chartRef.current = null;
    };
  }, []);

  // Keep the SVG surface sized to its container.
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const resize = () => {
      try {
        chartRef.current?.resize();
      } catch {
        // A resize race during disposal must never fail the chart surface.
      }
    };
    if (typeof ResizeObserver === "function") {
      const observer = new ResizeObserver(resize);
      observer.observe(container);
      return () => observer.disconnect();
    }
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const failureNote = (
    <DataUnavailable
      title={`${dataset.title} chart`}
      reason="The chart could not be prepared in this browser within the time allowed. No values are estimated here — the documented values are shown in the table below."
      source={dataset.provenance}
      compact
    />
  );

  const statusAnnouncement =
    chartState === "ready"
      ? `${dataset.title} chart ready. Values in ${dataset.unit}. See the accompanying table.`
      : chartState === "failed"
        ? `${dataset.title} chart unavailable. Documented values are in the accompanying table below.`
        : `${dataset.title} chart preparing. Documented values are in the accompanying table below.`;

  return (
    <div className={styles.chartFrame} ref={hostRef}>
      <p className={styles.chartTitle}>{dataset.title}</p>
      <span className={`${styles.badge} ${styles.chartKindBadge}`}>
        {dataset.kind === "property"
          ? "Documented property"
          : "Documented example output — not measurements"}
      </span>
      <p className={styles.srOnly} role="status">
        {statusAnnouncement}
      </p>
      <ThermalChartErrorBoundary fallback={failureNote}>
        {chartState === "failed" ? (
          failureNote
        ) : (
          <>
            {chartState === "pending" ? (
              <p key="chart-pending" className={styles.chartPending}>
                Preparing chart… see the documented values in the table below.
              </p>
            ) : null}
            {/* Stable key: the pending <p> above unmounts on ready, and the
                keyed mount node must survive that transition untouched —
                ECharts owns the DOM inside it. */}
            <div
              key="chart-mount"
              ref={mountRef}
              className={styles.chartMount}
              style={{ height: `${height}px`, width: "100%" }}
              aria-hidden="true"
            />
          </>
        )}
      </ThermalChartErrorBoundary>
      <table className={styles.chartTable}>
        <caption>
          {dataset.title} — {dataset.unit}
        </caption>
        <thead>
          <tr>
            <th scope="col">Material</th>
            <th scope="col">Documented value</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              <td>
                {row.value} {dataset.unit}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.chartCaption}>
        {dataset.provenance}.{dataset.note ? ` ${dataset.note}` : ""}
      </p>
    </div>
  );
}
