import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { documentedThermalDatasets } from "@/data/thermal";

const echartsMocks = vi.hoisted(() => {
  const instance = {
    setOption: vi.fn(),
    resize: vi.fn(),
    dispose: vi.fn(),
  };
  return {
    instance,
    init: vi.fn(() => instance),
    use: vi.fn(),
  };
});

vi.mock("echarts/core", () => ({
  use: echartsMocks.use,
  init: echartsMocks.init,
}));
vi.mock("echarts/charts", () => ({ BarChart: {} }));
vi.mock("echarts/components", () => ({ GridComponent: {}, TooltipComponent: {} }));
vi.mock("echarts/renderers", () => ({ SVGRenderer: {} }));

// Imported after the echarts mocks so ThermalChart registers against them.
import { ThermalChart } from "@/components/research/ThermalChart";

const specificHeat = documentedThermalDatasets.find((dataset) => dataset.id === "specific-heat");
if (!specificHeat) throw new Error("specific-heat fixture missing");

type CapturedOption = {
  yAxis: { max: number };
  xAxis: { data: string[] };
  series: { data: number[]; label: { formatter: (params: { value: number }) => string } }[];
};

function lastOption(): CapturedOption {
  const call = echartsMocks.instance.setOption.mock.calls.at(-1);
  if (!call) throw new Error("setOption was never called");
  return call[0] as CapturedOption;
}

describe("ThermalChart bounded mount (L-1/L-6)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    echartsMocks.init.mockReturnValue(echartsMocks.instance);
    // rAF never fires (hidden-tab behaviour): the chart must not depend on it.
    vi.stubGlobal("requestAnimationFrame", vi.fn(() => 0));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("mounts via the 600ms fallback even when rAF never fires, and keeps the table", () => {
    render(<ThermalChart dataset={specificHeat} />);

    // Table (the text alternative) is present immediately, before any mount.
    expect(screen.getByText("900 J/(kg·K)")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("chart preparing");
    expect(screen.getByText("Documented property")).toBeInTheDocument();
    expect(echartsMocks.init).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(599);
    });
    expect(echartsMocks.init).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(echartsMocks.init).toHaveBeenCalledTimes(1);
    expect(echartsMocks.instance.setOption).toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("chart ready");
  });

  it("fixes yAxis.max from the full dataset, unchanged by a material filter", () => {
    render(<ThermalChart dataset={specificHeat} labels={["Si-C"]} />);

    act(() => {
      vi.advanceTimersByTime(600);
    });

    const option = lastOption();
    // Full-dataset max is 900 → nice ceiling 1000, even though only the
    // Si-C bar (900) is plotted and Graphite (700) is filtered out.
    expect(option.yAxis.max).toBe(1000);
    expect(option.xAxis.data).toEqual(["Si-C"]);
    expect(option.series[0].data).toEqual([900]);
    // Bar labels carry the short unit.
    expect(option.series[0].label.formatter({ value: 900 })).toBe("900 J/(kg·K)");
  });

  it("renders the compact failure note (and still the table) when init fails", () => {
    echartsMocks.init.mockImplementation(() => {
      throw new Error("echarts unavailable in this browser");
    });

    render(<ThermalChart dataset={specificHeat} />);

    act(() => {
      vi.advanceTimersByTime(600);
    });

    expect(screen.getByText(/could not be prepared in this browser/)).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("chart unavailable");
    expect(screen.getByText("900 J/(kg·K)")).toBeInTheDocument();
  });

  it("disposes the chart instance on unmount", () => {
    const { unmount } = render(<ThermalChart dataset={specificHeat} />);

    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(echartsMocks.init).toHaveBeenCalledTimes(1);

    unmount();
    expect(echartsMocks.instance.dispose).toHaveBeenCalled();
  });
});
