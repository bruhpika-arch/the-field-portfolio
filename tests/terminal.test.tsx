import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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

const stageTitle = () => document.getElementById("terminal-stage-title")?.textContent;

describe("terminal workstation", () => {
  beforeEach(() => {
    mockPush.mockClear();
    window.localStorage.clear();
    window.history.replaceState(null, "", "/terminal");
  });

  it("typing during boot skips it immediately", () => {
    const { input } = setup();
    expect(screen.queryByText(/HANDOVER/)).not.toBeInTheDocument();
    fireEvent.change(input, { target: { value: "h" } });
    expect(screen.getByText(/HANDOVER/)).toBeInTheDocument();
  });

  it("help lists the index instruments and completion", () => {
    const { input, form } = setup();
    run(input, form, "help");
    expect(screen.getByText(/index and instruments/)).toBeInTheDocument();
    expect(screen.getAllByText(/Tab completes/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/visualize/).length).toBeGreaterThan(0);
  });

  it("skills, cat and contact answer from shared data without navigating", () => {
    const { input, form } = setup();
    run(input, form, "skills");
    expect(screen.getByText(/Python, C\+\+, Dart/)).toBeInTheDocument();
    run(input, form, "cat 1");
    expect(screen.getByText(/Provenance-grounded parameter assembly/)).toBeInTheDocument();
    run(input, form, "email");
    expect(screen.getByText(/github\.com\/bruhpika/)).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("research mounts the stage and a station mounts its instrument", () => {
    const { input, form } = setup();
    run(input, form, "research");
    expect(stageTitle()).toBe("Research index");
    expect(window.location.search).toBe("?view=research");
    run(input, form, "open cheme");
    expect(stageTitle()).toBe("ChemE-LLM");
    expect(window.location.search).toBe("?view=cheme-llm");
    expect(screen.getByRole("group", { name: /Knowledge engine rotation/ })).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("visualize and inspect aperture reuse the drawn plate", () => {
    const { input, form } = setup();
    run(input, form, "visualize aperture");
    expect(stageTitle()).toBe("Aperture assembly");
    expect(window.location.search).toBe("?view=aperture");
    run(input, form, "inspect aperture");
    expect(stageTitle()).toBe("Aperture inspection");
    expect(window.location.search).toBe("?view=inspect");
    expect(screen.getByText(/Graduated ring/)).toBeInTheDocument();
  });

  it("goto profile still navigates the real route", () => {
    const { input, form } = setup();
    run(input, form, "goto profile");
    expect(mockPush).toHaveBeenCalledWith("/profile");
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

  it("unknown commands answer with guidance and a suggestion", () => {
    const { input, form } = setup();
    run(input, form, "reserch");
    expect(screen.getByText(/command not found: reserch/)).toBeInTheDocument();
    expect(screen.getByText(/did you mean:.*research/)).toBeInTheDocument();
  });

  it("theme switches the workstation surface", () => {
    const { input, form } = setup();
    run(input, form, "theme contrast");
    expect(document.querySelector("[data-theme='contrast']")).not.toBeNull();
  });

  it("clear removes the boot record too", () => {
    const { input, form } = setup();
    run(input, form, "help");
    expect(screen.getByText(/HANDOVER/)).toBeInTheDocument();
    run(input, form, "clear");
    expect(screen.queryByText(/HANDOVER/)).not.toBeInTheDocument();
  });

  it("history persists and ArrowUp recalls it", () => {
    const { input, form } = setup();
    run(input, form, "date");
    expect(window.localStorage.getItem("field:terminal-history")).toContain("date");
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input).toHaveValue("date");
  });

  it("exit from the prompt offers the experience selector", async () => {
    const { input, form } = setup();
    run(input, form, "exit");
    await waitFor(() =>
      expect(screen.getByText(/opening the experience selector/)).toBeInTheDocument(),
    );
  });
});
