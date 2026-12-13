import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { FieldProvider } from "@/components/field-provider";
import { TerminalExperience } from "@/components/terminal/TerminalExperience";

const mockPush = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

function setup() {
  render(
    <FieldProvider>
      <TerminalExperience />
    </FieldProvider>,
  );
  const input = screen.getByLabelText(/Terminal command/);
  const form = input.closest("form");
  if (!form) throw new Error("terminal form not found");
  return { input, form };
}

function run(input: HTMLElement, form: HTMLFormElement, command: string) {
  fireEvent.change(input, { target: { value: command } });
  fireEvent.submit(form);
}

describe("terminal usability", () => {
  beforeEach(() => {
    mockPush.mockClear();
    window.localStorage.clear();
  });

  it("typing during boot skips it immediately", () => {
    const { input } = setup();
    expect(screen.queryByText(/discipline:/i)).not.toBeInTheDocument();
    fireEvent.change(input, { target: { value: "h" } });
    expect(screen.getByText(/discipline:/i)).toBeInTheDocument();
  });

  it("clicking the window focuses the prompt", () => {
    const { input } = setup();
    const win = input.closest("form")?.parentElement;
    if (!win) throw new Error("window not found");
    fireEvent.click(win);
    expect(input).toHaveFocus();
  });

  it("help lists the fuller command set", () => {
    const { input, form } = setup();
    run(input, form, "help");
    expect(screen.getByText(/skills/)).toBeInTheDocument();
    expect(screen.getByText(/goto <place>/)).toBeInTheDocument();
  });

  it("skills, cat and email answer from shared data without navigating", () => {
    const { input, form } = setup();
    run(input, form, "skills");
    expect(screen.getByText(/Python, C\+\+, Dart/)).toBeInTheDocument();
    run(input, form, "cat 1");
    expect(screen.getByText(/Provenance-grounded parameter assembly/)).toBeInTheDocument();
    run(input, form, "email");
    expect(screen.getByText(/github\.com\/bruhpika/)).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("open accepts names as well as numbers", () => {
    const { input, form } = setup();
    run(input, form, "open thermal");
    expect(mockPush).toHaveBeenCalledWith("/research/battery-thermal");
  });

  it("Tab completes a command and an argument", () => {
    const { input } = setup();
    fireEvent.change(input, { target: { value: "op" } });
    fireEvent.keyDown(input, { key: "Tab" });
    expect(input).toHaveValue("open ");
    fireEvent.change(input, { target: { value: "open th" } });
    fireEvent.keyDown(input, { key: "Tab" });
    expect(input).toHaveValue("open thermal ");
  });

  it("unknown commands answer with guidance", () => {
    const { input, form } = setup();
    run(input, form, "bogus");
    expect(screen.getByText(/command not found: bogus/)).toBeInTheDocument();
  });

  it("history persists and ArrowUp recalls it", () => {
    const { input, form } = setup();
    run(input, form, "date");
    expect(window.localStorage.getItem("field:terminal-history")).toContain("date");
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input).toHaveValue("date");
  });
});
