import { describe, expect, it } from "vitest";
import {
  complete,
  helpFor,
  parseInput,
  resolveStation,
  suggest,
  viewFromParam,
  viewParam,
  viewTitle,
} from "@/components/terminal/terminal-commands";

describe("terminal command language", () => {
  it("canonicalises aliases", () => {
    expect(parseInput("ls").verb).toBe("research");
    expect(parseInput("q").verb).toBe("exit");
    expect(parseInput("WhoAmI").verb).toBe("about");
    expect(parseInput("open Thermal").arg).toBe("thermal");
  });

  it("round-trips every stage view through the URL parameter", () => {
    const views = [
      { mode: "idle" },
      { mode: "research" },
      { mode: "station", slug: "cheme-llm" },
      { mode: "aperture", inspect: false },
      { mode: "aperture", inspect: true },
    ] as const;
    for (const view of views) {
      expect(viewFromParam(viewParam(view))).toEqual(view);
    }
    expect(viewFromParam("not-a-view")).toEqual({ mode: "idle" });
    expect(viewTitle({ mode: "aperture", inspect: true })).toMatch(/inspection/i);
  });

  it("resolves stations by index, alias, slug and title fragment", () => {
    for (const token of ["1", "01", "parallm", "pybamm", "evidence", "parallm-pybamm"]) {
      expect(resolveStation(token)?.slug).toBe("parallm-pybamm");
    }
    expect(resolveStation("cheme")?.slug).toBe("cheme-llm");
    expect(resolveStation("battery")?.slug).toBe("battery-thermal");
    expect(resolveStation("thermal field")?.slug).toBe("battery-thermal");
    expect(resolveStation("nonsense")).toBeNull();
  });

  it("completes commands and arguments to the longest safe prefix", () => {
    expect(complete("op").value).toBe("open ");
    expect(complete("open th").value).toBe("open thermal ");
    expect(complete("ope").value).toBe("open ");
    // Canonical names only: `o` is uniquely `open` for completion.
    expect(complete("o").value).toBe("open ");
    const partial = complete("c");
    expect(partial.value).toBe("c");
    expect(partial.candidates.length).toBeGreaterThan(1);
    expect(complete("").candidates).toEqual([]);
  });

  it("suggests prefix matches and near-misses", () => {
    expect(suggest("reserch")).toContain("research");
    expect(suggest("opne")).toContain("open");
    expect(suggest("open th")).toContain("thermal");
    expect(suggest("zzzzzz")).toEqual([]);
  });

  it("explains one command with its aliases", () => {
    expect(helpFor("open")).toContain("aliases: o");
    expect(helpFor("nope")).toBeNull();
  });
});
