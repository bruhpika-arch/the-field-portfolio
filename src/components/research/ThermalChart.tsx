"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { tokens } from "@/lib/tokens";
import { useReducedMotion } from "@/hooks/useEnvironment";
import type { ThermalBarDataset } from "@/data/thermal";
import styles from "./research.module.css";

/** ECharts touches the DOM, so it is loaded only in the browser. */
const ReactECharts = dynamic(() => import("echarts-for-react"), {
  ssr: false,
  loading: () => <p className={styles.vizNote}>Preparing chart…</p>,
});

type TooltipParam = { name?: string; value?: number | string };

export interface ThermalChartProps {
  dataset: ThermalBarDataset;
  /** Limit the plotted rows; omit to plot every documented series. */
  labels?: string[];
  height?: number;
}

/**
 * Bar chart rendered strictly from a committed, provenance-bearing dataset.
 * A data table is always present as a text alternative.
 */
export function ThermalChart({ dataset, labels, height = 210 }: ThermalChartProps) {
  const reducedMotion = useReducedMotion();

  /**
   * The chart is mounted only after the page has settled. ECharts manages its
   * own DOM node, so mounting it during the initial commit could dispose it
   * while React is still rendering (React 19 reports a synchronous root
   * unmount). The data table below renders immediately as the text alternative.
   */
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let secondFrame = 0;
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => setReady(true));
    });
    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
    };
  }, []);

  const rows = useMemo(
    () =>
      labels
        ? dataset.series.filter((row) => labels.includes(row.label))
        : dataset.series,
    [dataset.series, labels],
  );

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
        name: dataset.unit,
        nameTextStyle: { color: tokens.alloy, fontSize: 10, align: "left" },
        axisLine: { show: true, lineStyle: { color: tokens.alloy } },
        axisLabel: { color: tokens.frost, fontSize: 11 },
        splitLine: { lineStyle: { color: tokens.graphite } },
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
            formatter: (params: TooltipParam) => `${params.value ?? ""}`,
          },
        },
      ],
    }),
    [dataset.title, dataset.unit, reducedMotion, rows],
  );

  return (
    <div className={styles.chartFrame}>
      <h4 className={styles.chartTitle}>{dataset.title}</h4>
      {ready ? (
        <ReactECharts
          option={option}
          opts={{ renderer: "svg" }}
          style={{ height: `${height}px`, width: "100%" }}
          aria-label={`${dataset.title}. Values in ${dataset.unit}. See the accompanying table.`}
          role="img"
        />
      ) : (
        <p className={styles.chartPending}>Preparing chart… see the documented values in the table below.</p>
      )}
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
