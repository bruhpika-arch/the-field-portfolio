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
    // Completion changes the value, so Tab is consumed.
    expect(fireEvent.keyDown(input, { key: "Tab" })).toBe(false);
    expect(input).toHaveValue("open ");
    fireEvent.change(input, { target: { value: "open th" } });
    fireEvent.keyDown(input, { key: "Tab" });
    expect(input).toHaveValue("open thermal ");
  });

  it("Shift+Tab passes through untouched — no focus trap (T-01)", () => {
    const { input } = setup();
    fireEvent.change(input, { target: { value: "op" } });
    const notPrevented = fireEvent.keyDown(input, { key: "Tab", shiftKey: true });
    expect(notPrevented).toBe(true);
    expect(input).toHaveValue("op");
  });

  it("Tab with empty or no-candidate input falls through naturally (T-01)", () => {
    const { input } = setup();
    expect(fireEvent.keyDown(input, { key: "Tab" })).toBe(true);
    fireEvent.change(input, { target: { value: "zzzzzz" } });
    expect(fireEvent.keyDown(input, { key: "Tab" })).toBe(true);
    expect(input).toHaveValue("zzzzzz");
  });

  it("Escape after boot blurs the input out of the prompt (T-01)", () => {
    const { input, form } = setup();
    run(input, form, "date"); // typing/submitting skips boot
    (input as HTMLElement).focus();
    expect(document.activeElement).toBe(input);
    fireEvent.keyDown(input, { key: "Escape" });
    expect(document.activeElement).not.toBe(input);
  });

  it("help lists goto terminal/selector and the motion topic (T-02)", () => {
    const { input, form } = setup();
    run(input, form, "help goto");
    expect(screen.getByText(/goto.*terminal.*selector/)).toBeInTheDocument();
    run(input, form, "help nope");
    expect(screen.getByText(/no help topic "nope" — try:.*motion/)).toBeInTheDocument();
    run(input, form, "goto nowhere");
    expect(screen.getByText(/unknown place.*terminal.*selector/)).toBeInTheDocument();
  });

  it("stage controls return focus to the input; typed commands never move it (T-03a)", () => {
    const { input, form } = setup();
    run(input, form, "inspect aperture");
    const assemble = screen.getByRole("button", { name: "Assemble" });
    assemble.focus();
    fireEvent.click(assemble);
    expect(stageTitle()).toBe("Aperture assembly");
    expect(document.activeElement).toBe(input);
    // Typed path: focus already in the input stays in the input.
    input.focus();
    run(input, form, "inspect aperture");
    expect(stageTitle()).toBe("Aperture inspection");
    expect(document.activeElement).toBe(input);
  });

  it("announces boot completion once via a polite status (T-03b)", async () => {
    const { input } = setup();
    fireEvent.change(input, { target: { value: "h" } }); // skips boot
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(/Terminal ready/),
    );
  });

  it("history stashes the draft and restores it past the newest entry (T-03e)", () => {
    const { input, form } = setup();
    run(input, form, "date");
    run(input, form, "skills");
    fireEvent.change(input, { target: { value: "draft in progress" } });
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input).toHaveValue("skills");
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input).toHaveValue("date");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input).toHaveValue("skills");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input).toHaveValue("draft in progress");
  });

  it("editing a recalled entry resets the history walk (T-03e)", () => {
    const { input, form } = setup();
    run(input, form, "date");
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input).toHaveValue("date");
    fireEvent.change(input, { target: { value: "datf" } });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input).toHaveValue("datf");
  });

  it("consecutive duplicate submissions are deduped in history (T-03e)", () => {
    const { input, form } = setup();
    run(input, form, "date");
    run(input, form, "date");
    const stored = JSON.parse(
      window.localStorage.getItem("field:terminal-history") ?? "[]",
    ) as string[];
    expect(stored).toEqual(["date"]);
  });

  it("aperture plate is a keyboard-adjustable slider with a live readout (T-04)", () => {
    const { input, form } = setup();
    run(input, form, "inspect aperture");
    const plate = screen.getByRole("slider", { name: /Aperture plate/ });
    expect(plate).toHaveAttribute("tabIndex", "0");
    fireEvent.keyDown(plate, { key: "ArrowRight" });
    expect(plate).toHaveAttribute("aria-valuenow", "5");
    fireEvent.keyDown(plate, { key: "ArrowUp" });
    expect(screen.getByText(/θ 005° · r 0\.05/)).toBeInTheDocument();
    expect(screen.getByText(/θ 005° · r 0\.05/)).not.toHaveAttribute("aria-hidden");
  });

  it("header labels are honest and dynamic, not decorative (T-04)", () => {
    const { input, form } = setup();
    expect(screen.queryByText(/SESSION 001/)).not.toBeInTheDocument();
    expect(screen.queryByText(/80×24/)).not.toBeInTheDocument();
    expect(screen.getByText(/LINES \d+/)).toBeInTheDocument();
    run(input, form, "date");
    expect(screen.getByText(/LINES [1-9]\d*/)).toBeInTheDocument();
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
