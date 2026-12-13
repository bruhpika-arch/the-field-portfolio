import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { FieldProvider } from "@/components/field-provider";
import { MotionLab } from "@/components/motion-lab/MotionLab";

// jsdom has no SVG geometry API; the flythrough schematic only needs lengths.
for (const name of ["SVGPathElement", "SVGGeometryElement"] as const) {
  const ctor = (globalThis as unknown as Record<string, unknown>)[name] as
    | { prototype: Record<string, unknown> }
    | undefined;
  if (!ctor) continue;
  ctor.prototype.getTotalLength = () => 400;
  ctor.prototype.getPointAtLength = () => ({ x: 0, y: 0 });
}

function cardFor(title: string): HTMLElement {
  const heading = screen.getByRole("heading", { name: title });
  const card = heading.closest("article");
  if (!card) throw new Error(`card not found for ${title}`);
  return card as HTMLElement;
}

describe("Motion Lab transport (brief §6)", () => {
  it("renders ten cards each with Replay, Reset and Normal/Reduced/Off", () => {
    render(
      <FieldProvider>
        <MotionLab />
      </FieldProvider>,
    );

    expect(screen.getAllByRole("button", { name: "Replay" })).toHaveLength(10);
    expect(screen.getAllByRole("button", { name: "Reset" })).toHaveLength(10);
    for (const mode of ["Normal", "Reduced", "Off"]) {
      expect(screen.getAllByRole("button", { name: mode })).toHaveLength(10);
    }
    expect(screen.getByRole("heading", { name: "Motion Lab" })).toBeInTheDocument();
  });

  it("Off mode stops at the static final state", () => {
    render(
      <FieldProvider>
        <MotionLab />
      </FieldProvider>,
    );

    const card = cardFor("Liquid cursor reveal");
    fireEvent.click(within(card).getByRole("button", { name: "Off" }));
    expect(within(card).getByText(/Off — static final state/)).toBeInTheDocument();
    // Static documented list, no lens interactivity required.
    expect(within(card).getByText(/Documented annotations — static final state/)).toBeInTheDocument();
  });

  it("Reduced swarm preview shows no cursor agents (production final state)", () => {
    render(
      <FieldProvider>
        <MotionLab />
      </FieldProvider>,
    );

    const card = cardFor("Swarm construction");
    fireEvent.click(within(card).getByRole("button", { name: "Reduced" }));
    expect(
      within(card).getByText(/final state — no swarm \(reduced\/off\)/),
    ).toBeInTheDocument();
  });

  it("Carousel Next advances the front facet to 02", () => {
    render(
      <FieldProvider>
        <MotionLab />
      </FieldProvider>,
    );

    const card = cardFor("Cylinder carousel");
    fireEvent.click(within(card).getByRole("button", { name: "Next" }));
    expect(within(card).getByText(/Front: 02/)).toBeInTheDocument();
  });
});
