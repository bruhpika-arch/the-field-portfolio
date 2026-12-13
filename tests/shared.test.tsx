import { describe, expect, it } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { FieldProvider, useField } from "@/components/field-provider";
import { site } from "@/data/site";

function Probe() {
  const { state, setSection, setInspectorOpen, setActiveStation, setMotion } = useField();
  return (
    <div>
      <output data-testid="section">{state.section}</output>
      <output data-testid="sceneMode">{state.sceneMode}</output>
      <output data-testid="station">{state.activeStation ?? "none"}</output>
      <output data-testid="motion">{state.motion}</output>
      <button onClick={() => setSection("research")}>go research</button>
      <button onClick={() => setActiveStation("cheme-llm")}>select station</button>
      <button onClick={() => setInspectorOpen(true)}>open inspector</button>
      <button onClick={() => setMotion("reduced")}>reduce motion</button>
    </div>
  );
}

describe("shared instrument state", () => {
  it("derives scene mode from section and inspector state", async () => {
    render(
      <FieldProvider>
        <Probe />
      </FieldProvider>,
    );

    expect(screen.getByTestId("section")).toHaveTextContent("field");
    expect(screen.getByTestId("sceneMode")).toHaveTextContent("field");

    await act(async () => screen.getByText("go research").click());
    expect(screen.getByTestId("sceneMode")).toHaveTextContent("stations");

    await act(async () => screen.getByText("select station").click());
    expect(screen.getByTestId("station")).toHaveTextContent("cheme-llm");

    await act(async () => screen.getByText("open inspector").click());
    expect(screen.getByTestId("sceneMode")).toHaveTextContent("inspector");
  });

  it("supports an explicit motion override", async () => {
    render(
      <FieldProvider>
        <Probe />
      </FieldProvider>,
    );
    await act(async () => screen.getByText("reduce motion").click());
    expect(screen.getByTestId("motion")).toHaveTextContent("reduced");
  });
});

describe("public identity", () => {
  it("uses verified links only", () => {
    expect(site.github).toBe("https://github.com/bruhpika");
    expect(site.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
    // V4 routing decision (docs/ORCHESTRATION_V4.md): FIELD home moved
    // to /field; / is the experience selector.
    expect(site.nav.map((item) => item.href)).toEqual([
      "/field",
      "/research",
      "/profile",
      "/contact",
    ]);
  });

  it("does not expose private CV identifiers", () => {
    const serialised = JSON.stringify(site);
    for (const pattern of [
      new RegExp(["24", "CHB0A28"].join(""), "i"),
      new RegExp(["905", "9460243"].join("")),
      new RegExp(["@student", "\\.nitw\\.ac\\.in"].join(""), "i"),
    ]) {
      expect(serialised).not.toMatch(pattern);
    }
  });
});
