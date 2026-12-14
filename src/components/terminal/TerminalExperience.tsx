"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { SectionSync } from "@/components/section-sync";
import { useField } from "@/components/field-provider";
import { site } from "@/data/site";
import { projects } from "@/data/projects";
import {
  capabilities,
  education,
  experience,
  profileStatus,
  researchInterests,
} from "@/data/profile";
import { requestExperienceTransition } from "@/lib/experience-transition";
import type { ProjectSlug } from "@/types";
import { TerminalStage } from "./TerminalStage";
import {
  IDLE_VIEW,
  argCandidates,
  complete,
  helpFor,
  helpLines,
  parseInput,
  resolveStation,
  specFor,
  suggest,
  viewFromParam,
  viewParam,
  type TerminalView,
} from "./terminal-commands";
import styles from "./terminal.module.css";

interface Line {
  kind: "in" | "out" | "err" | "meta";
  text: string;
}

interface BootStage {
  label: string;
  lines: string[];
}

const HISTORY_KEY = "field:terminal-history";
const THEME_KEY = "field:terminal-theme";
const MAX_LINES = 200;

const QUICK_COMMANDS = [
  "help",
  "research",
  "open parallm",
  "open cheme",
  "open thermal",
  "visualize aperture",
  "inspect aperture",
  "skills",
  "contact",
  "clear",
] as const;

function loadHistory(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(HISTORY_KEY) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string").slice(-50)
      : [];
  } catch {
    return [];
  }
}

function probeWebGL(): string {
  if (typeof WebGLRenderingContext === "undefined") return "unavailable";
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!context) return "unavailable";
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return "available";
  } catch {
    return "unknown";
  }
}

/** Boot lines are assembled from real environment and record values. Nothing
 *  here imitates a network request or a load that is not happening. */
function buildBootStages(): BootStage[] {
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const osReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const motion = document.documentElement.dataset.motion ?? "full";
  const motionLabel = motion === "off" ? "OFF" : motion === "reduced" ? "REDUCED" : "NORMAL";
  return [
    { label: "VOID", lines: [] },
    {
      label: "ENVIRONMENT",
      lines: [
        `viewport ${window.innerWidth}×${window.innerHeight} · dpr ${window.devicePixelRatio.toFixed(2)}`,
        `pointer ${coarse ? "coarse" : "fine"} · motion ${motionLabel}${osReduced ? " · OS requests reduced" : ""}`,
        `runtime ${navigator.platform || "web"} · ${navigator.hardwareConcurrency ?? "?"} logical cores · webgl ${probeWebGL()}`,
      ],
    },
    {
      label: "FIELD SYSTEM",
      lines: ["HBK / FIELD SYSTEM · THE FIELD", `operator ${site.owner}`],
    },
    {
      label: "OPERATOR RECORD",
      lines: [
        `discipline ${site.discipline}`,
        `status ${profileStatus}`,
        `education ${education.degree} · ${education.institution} · ${education.grade}`,
      ],
    },
    {
      label: "RESEARCH ARCHIVE",
      lines: projects.map(
        (project) => `${project.index}  ${project.title} — ${project.subtitle}`,
      ),
    },
    {
      label: "NAVIGATION",
      lines: [
        "routes field · research · profile · contact",
        "experiences field · editorial · terminal · lab",
      ],
    },
    {
      label: "HANDOVER",
      lines: ['prompt ready · type "help" or tap a command below'],
    },
  ];
}

export function TerminalExperience() {
  const router = useRouter();
  const { state, setMotionPreference } = useField();
  const animated = state.motion === "full" && !state.motionOff;

  // Built once on the client. It is not rendered before the first stage is
  // visible, so server and hydration output stay identical.
  const bootStages = useMemo<BootStage[]>(
    () => (typeof window === "undefined" ? [] : buildBootStages()),
    [],
  );
  const [bootVisible, setBootVisible] = useState(0);
  const [bootSkipped, setBootSkipped] = useState(false);
  const [bootCleared, setBootCleared] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [command, setCommand] = useState("");
  const [history, setHistory] = useState<string[]>(loadHistory);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [view, setView] = useState<TerminalView>(IDLE_VIEW);
  const [theme, setTheme] = useState<"night" | "contrast">("night");

  // bootAnnouncement is derived from bootDone at render (see below).
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const bootTimersRef = useRef<number[]>([]);
  // The in-progress input stashed on the first ArrowUp, restored when
  // ArrowDown walks past the newest history entry (T-03e).
  const draftRef = useRef("");

  const focusInput = () => inputRef.current?.focus({ preventScroll: true });

  // Fine pointers get the prompt focused; touch devices keep the keyboard down.
  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, []);

  // Persisted display theme (same palette, two levels of contrast). Deferred
  // one microtask so hydration does not cascade a second render, matching the
  // provider's storage-hydration pattern.
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const stored = window.localStorage.getItem(THEME_KEY);
        if (stored === "contrast" || stored === "night") setTheme(stored);
      } catch {
        // Storage may be blocked; the default theme still applies.
      }
    });
  }, []);

  const applyTheme = (next: "night" | "contrast") => {
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // Non-fatal.
    }
  };

  // Boot: staged, honest, interruptible. Reduced/OFF show it all at once by
  // derivation, so a preference change never needs a cascading state write.
  useEffect(() => {
    if (!animated) return;
    const timers: number[] = [];
    bootStages.forEach((_, index) => {
      timers.push(
        window.setTimeout(() => {
          // Functional update: a re-run can only move the reveal forward.
          setBootVisible((current) => Math.max(current, index + 1));
        }, 200 + index * 280),
      );
    });
    bootTimersRef.current = timers;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      bootTimersRef.current = [];
    };
  }, [animated, bootStages]);

  const bootDone =
    !animated || bootSkipped || (bootStages.length > 0 && bootVisible >= bootStages.length);
  const bootShown = !animated || bootSkipped ? bootStages.length : bootVisible;

  // Boot readiness announcement (T-03b): the staged boot renders with
  // aria-live="off" so it does not flood a screen reader stage by stage.
  // Derived at render: once boot is done the polite status line carries the
  // readiness text, so it is announced exactly once.
  const bootAnnouncement = bootDone
    ? 'Terminal ready. Type "help" or tap a command below.'
    : "";

  const skipBoot = useCallback(() => {
    bootTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    bootTimersRef.current = [];
    setBootSkipped(true);
  }, []);

  // URL-backed stage views: every stage is a history entry and a direct URL.
  const pushView = useCallback((next: TerminalView) => {
    setView(next);
    const param = viewParam(next);
    window.history.pushState(
      { fieldTerminal: true, view: param ?? "idle" },
      "",
      param ? `/terminal?view=${encodeURIComponent(param)}` : "/terminal",
    );
  }, []);

  useEffect(() => {
    // Deferred one microtask: direct URLs are read after hydration without a
    // cascading render, and a prior idle entry is planted so exit/back always
    // returns to the prompt even when the visitor arrived on a deep view.
    queueMicrotask(() => {
      const initialParam = new URLSearchParams(window.location.search).get("view");
      const initial = viewFromParam(initialParam);
      window.history.replaceState({ fieldTerminal: true, view: "idle" }, "", "/terminal");
      if (initialParam && initial.mode !== "idle") {
        window.history.pushState(
          { fieldTerminal: true, view: initialParam },
          "",
          `/terminal?view=${encodeURIComponent(initialParam)}`,
        );
      }
      setView(initial);
    });
    const onPop = () => {
      const param = new URLSearchParams(window.location.search).get("view");
      setView(viewFromParam(param));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Stick-to-bottom (T-03c): only follow new lines when the reader was
  // already at (or near) the bottom before they arrived. If they scrolled
  // up to re-read, leave their reading position alone.
  useEffect(() => {
    const node = outputRef.current;
    if (!node) return;
    const distanceFromBottom = node.scrollHeight - node.scrollTop - node.clientHeight;
    if (distanceFromBottom <= 80) node.scrollTop = node.scrollHeight;
  }, [lines, bootShown]);

  const print = (kind: Line["kind"], text: string) =>
    setLines((current) => [...current.slice(-(MAX_LINES - 1)), { kind, text }]);

  const openResearch = () => {
    pushView({ mode: "research" });
    print("out", "research index mounted in the stage:");
    projects.forEach((project) =>
      print("out", `${project.index}  ${project.title} — ${project.subtitle}`),
    );
    print("meta", "select a station in the stage · open parallm | open cheme | open thermal");
  };

  const openStation = (slug: ProjectSlug) => {
    const project = projects.find((item) => item.slug === slug);
    if (!project) return;
    pushView({ mode: "station", slug: project.slug });
    print("out", `mounting ${project.index} / ${project.title} in the stage …`);
    print("out", project.summary);
    print("meta", `exit returns to the previous stage · full route /research/${project.slug}`);
  };

  const openAperture = (inspect: boolean) => {
    pushView({ mode: "aperture", inspect });
    print(
      "out",
      inspect
        ? "aperture inspection mounted: pointer and keyboard angle/radius readout is live …"
        : "assembling the aperture from its drafting layer …",
    );
    print("meta", "the plate is drawn, not a second WebGL scene · exit returns to the prompt");
  };

  const exitView = () => {
    if (view.mode === "idle") {
      print("out", "opening the experience selector …");
      requestExperienceTransition("/", "the experience selector");
      return;
    }
    print("out", "returning to the previous terminal state …");
    window.history.back();
  };

  // Stage/footer controls (T-03a): a stage change initiated by a stage
  // control returns focus to the terminal input, predictably. The clicked
  // control often unmounts with the new stage (e.g. Exit stage), which would
  // otherwise drop focus to <body>; the input is never unmounted, so it is
  // the safe landing spot. TerminalStage falls back to its heading
  // (tabIndex=-1) only if focus is ever lost to <body> anyway.
  // Typed commands call the unwrapped handlers above and NEVER move focus.
  const openStationFromStage = (slug: ProjectSlug) => {
    openStation(slug);
    focusInput();
  };
  const openResearchFromStage = () => {
    openResearch();
    focusInput();
  };
  const openApertureFromStage = (inspect: boolean) => {
    openAperture(inspect);
    focusInput();
  };
  const exitFromStage = () => {
    exitView();
    focusInput();
  };

  const runCommand = (raw: string) => {
    const input = raw.trim();
    print("in", `$ ${input}`);
    if (!input) return;
    const parsed = parseInput(input);
    const { verb, arg } = parsed;

    switch (verb) {
      case "help": {
        if (arg) {
          const line = helpFor(arg);
          if (line) print("out", line);
          else
            print(
              "err",
              `no help topic "${arg}" — try: ${argCandidates("help").join(", ")}`,
            );
          break;
        }
        helpLines().forEach((line) => print("out", line));
        break;
      }
      case "about":
        print("out", site.owner);
        print("out", site.discipline);
        print("out", `${site.introduction} ${profileStatus}.`);
        print("meta", "goto profile opens the full operator record");
        break;
      case "research":
        openResearch();
        break;
      case "open": {
        if (!arg) {
          print("err", "open needs a target — open research | open parallm | open cheme | open thermal | open aperture");
          break;
        }
        if (arg === "research") {
          openResearch();
          break;
        }
        if (arg === "aperture") {
          openAperture(false);
          break;
        }
        const station = resolveStation(arg);
        if (station) openStation(station.slug);
        else
          print(
            "err",
            `no station matches "${arg}" — try: open research, open parallm, open cheme, open thermal`,
          );
        break;
      }
      case "cat": {
        const station = resolveStation(arg);
        if (!station) {
          print("err", `no station matches "${arg}" — try: cat 1, cat cheme, cat thermal`);
          break;
        }
        print("out", `${station.index}  ${station.title} — ${station.subtitle}`);
        print("out", station.summary);
        print("out", `tools: ${station.tools.join(", ")}`);
        print("meta", `mount it with: open ${station.index}`);
        break;
      }
      case "skills":
        capabilities.forEach((group) =>
          print("out", `${group.title} — ${group.items.join(", ")}`),
        );
        break;
      case "experience":
        experience.forEach((entry) =>
          print(
            "out",
            `${entry.index}  ${entry.organisation} — ${entry.role} (${entry.period})`,
          ),
        );
        break;
      case "profile":
        print("out", site.owner);
        print("out", site.discipline);
        print("out", `status: ${profileStatus}`);
        print("out", `${education.degree} · ${education.institution} · ${education.grade}`);
        print(
          "out",
          `${capabilities.length} capability groups · ${experience.length} experience entries`,
        );
        print("meta", "goto profile opens the route · contact prints the open channel");
        break;
      case "education":
        print("out", `${education.degree} — ${education.institution}`);
        print("out", `${education.period} · ${education.grade}`);
        break;
      case "interests":
        print("out", researchInterests.join(", "));
        break;
      case "contact":
        print("out", `email: ${site.email}`);
        print("out", `github: ${site.github}`);
        print("out", `linkedin: ${site.linkedin}`);
        print("meta", "goto contact opens the open-channel route");
        break;
      case "visualize":
      case "inspect": {
        if (arg && arg !== "aperture") {
          print("err", `${verb} reads the aperture — try: ${verb} aperture`);
          break;
        }
        openAperture(verb === "inspect");
        break;
      }
      case "theme": {
        if (!arg) {
          print("out", `theme: ${theme} (options: night | contrast)`);
          break;
        }
        if (arg !== "night" && arg !== "contrast") {
          print("err", `unknown theme "${arg}" — use night | contrast`);
          break;
        }
        applyTheme(arg);
        print("out", `theme set to ${arg}.`);
        break;
      }
      case "goto": {
        const dest = arg.trim();
        if (dest === "field" || dest === "editorial" || dest === "lab") {
          const label = dest === "field" ? "THE FIELD" : dest === "editorial" ? "THE EDITORIAL" : "THE LAB";
          print("out", `entering ${label} …`);
          requestExperienceTransition(`/${dest}`, label);
        } else if (dest === "terminal") {
          print("out", "already in THE TERMINAL.");
        } else if (dest === "research" || dest === "profile" || dest === "contact") {
          print("out", `opening /${dest} …`);
          router.push(`/${dest}`);
        } else if (dest === "home" || dest === "selector") {
          print("out", "opening the experience selector …");
          requestExperienceTransition("/", "the experience selector");
        } else {
          print("err", `unknown place "${dest}" — try: field, editorial, lab, terminal, selector, research, profile, contact, home`);
        }
        break;
      }
      case "field":
        print("out", "entering THE FIELD …");
        requestExperienceTransition("/field", "THE FIELD");
        break;
      case "editorial":
        print("out", "entering THE EDITORIAL …");
        requestExperienceTransition("/editorial", "THE EDITORIAL");
        break;
      case "lab":
        print("out", "entering THE LAB …");
        requestExperienceTransition("/lab", "THE LAB");
        break;
      case "terminal":
        print("out", "already in THE TERMINAL.");
        break;
      case "switch":
        print("out", "opening the experience selector …");
        requestExperienceTransition("/", "the experience selector");
        break;
      case "resume":
        print("out", "PDF CV: /cv/harshith-bhardwaz-kenkari-cv.pdf");
        print("out", "opening the profile record (print view + download) …");
        router.push("/profile");
        break;
      case "motion": {
        const modes = ["auto", "normal", "reduced", "off"] as const;
        if (!arg) {
          print(
            "out",
            `motion preference: ${state.motionPreference} (effective: ${state.motionOff ? "off" : state.motion})`,
          );
          break;
        }
        if (!(modes as readonly string[]).includes(arg)) {
          print("err", `unknown motion mode "${arg}" — use auto | normal | reduced | off`);
          break;
        }
        setMotionPreference(arg as (typeof modes)[number]);
        print("out", `motion set to ${arg.toUpperCase()}.`);
        break;
      }
      case "date":
        print("out", new Date().toString());
        break;
      case "echo":
        print("out", input.replace(/^echo\s+/i, ""));
        break;
      case "clear":
        setLines([]);
        setBootCleared(true);
        break;
      case "exit":
        exitView();
        break;
      case "sudo":
        print("err", "nice try — this terminal is read-only by design, and every command already works without it.");
        break;
      default: {
        print("err", `command not found: ${parsed.verb}${arg ? ` ${arg}` : ""}`);
        const guesses = suggest(parsed.raw, 4);
        if (guesses.length) print("meta", `did you mean: ${guesses.join(" · ")}`);
        print("meta", 'type "help" for the command list, or tap a suggestion under the prompt');
      }
    }
  };

  const submit = (raw: string) => {
    if (!bootDone) skipBoot();
    const value = raw;
    setCommand("");
    const trimmed = value.trim();
    // Dedupe consecutive duplicates (T-03e): re-running the recalled newest
    // entry must not stack copies of it in history.
    if (trimmed && trimmed !== history[history.length - 1]) {
      const nextHistory = [...history.slice(-49), trimmed];
      setHistory(nextHistory);
      try {
        window.localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
      } catch {
        // Blocked storage: in-memory history still works this visit.
      }
    }
    draftRef.current = "";
    setHistoryIndex(-1);
    runCommand(value);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit(command);
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Shift+Tab (T-01): backward focus navigation passes through untouched.
    // Never preventDefault it, or the prompt becomes a focus trap.
    if (event.key === "Tab" && event.shiftKey) return;
    if (event.key === "Escape") {
      if (!bootDone) {
        event.preventDefault();
        skipBoot();
        return;
      }
      // Escape post-boot (T-01): move focus out of the input by blurring it.
      // There is no synthetic focus target to jump to; blurring returns focus
      // to the document, so the next Tab/Shift+Tab starts sequential
      // navigation from the following controls instead of being trapped in
      // the prompt.
      event.preventDefault();
      inputRef.current?.blur();
      return;
    }
    if (event.key === "Tab") {
      // preventDefault ONLY when completion actually changes the value: a
      // single candidate completes, or several candidates share a longer
      // common prefix. With no candidates — or nothing left to extend —
      // Tab must move focus naturally out of the prompt (T-01).
      const result = complete(command);
      if (result.value === command) return;
      event.preventDefault();
      setCommand(result.value);
      // Completion edits the current text, so abandon any history walk.
      if (historyIndex >= 0) setHistoryIndex(-1);
      return;
    }
    if (event.key === "ArrowUp" && history.length) {
      event.preventDefault();
      // Stash the draft on the first ArrowUp so ArrowDown past the newest
      // entry can restore it instead of discarding what was being typed.
      if (historyIndex < 0) draftRef.current = command;
      const next = historyIndex < 0 ? history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(next);
      setCommand(history[next]);
    }
    if (event.key === "ArrowDown" && historyIndex >= 0) {
      event.preventDefault();
      const next = historyIndex + 1;
      if (next >= history.length) {
        setHistoryIndex(-1);
        setCommand(draftRef.current);
      } else {
        setHistoryIndex(next);
        setCommand(history[next]);
      }
    }
  };

  const suggestions = useMemo(
    () => (command.trim() ? suggest(command, 5) : []),
    [command],
  );

  const chooseSuggestion = (token: string) => {
    if (historyIndex >= 0) setHistoryIndex(-1);
    const argMatch = command.match(/^(\S+)\s/);
    if (argMatch) {
      setCommand(`${argMatch[1]} ${token} `);
    } else {
      const spec = specFor(token);
      const needsArg = Boolean(spec?.args?.length) || token === "open" || token === "echo";
      setCommand(needsArg ? `${token} ` : token);
    }
    focusInput();
  };

  const motionLabel = state.motionOff
    ? "OFF"
    : state.motion === "reduced"
      ? "REDUCED"
      : "FULL";

  // Honest header counts (T-04): the real number of visible log lines
  // (boot transcript lines currently shown + command log lines), replacing
  // the static "SESSION 001" label.
  const visibleLineCount =
    (!bootCleared
      ? bootStages.slice(0, bootShown).reduce((total, stage) => total + stage.lines.length, 0)
      : 0) + lines.length;

  return (
    <div className={styles.terminalPage} data-theme={theme} data-booting={!bootDone || undefined}>
      <SectionSync section="terminal" />
      <div className={styles.shell}>
        <header className={styles.head}>
          <div className={styles.headTop}>
            <p className={styles.eyebrow}>THE TERMINAL / HBK@FIELD</p>
            <p className={styles.headMeta}>
              LINES {visibleLineCount} · MOTION {motionLabel} · THEME {theme.toUpperCase()}
            </p>
          </div>
          <h1 className={styles.title}>
            Terminal <em>workbench</em>
          </h1>
          <p className={styles.lede}>
            An interface to the computational world behind the research: commands
            drive a live instrument stage, and every stage has a direct control.
          </p>
        </header>

        <div className={styles.workstation}>
          <section className={styles.console} aria-label="Terminal session">
            <div className={styles.bar}>
              <span className={styles.barId}>hbk@field: ~</span>
              <span className={styles.barMeta}>TERMINAL V2</span>
              {!bootDone ? (
                <button type="button" className={styles.skip} onClick={skipBoot}>
                  Skip boot
                </button>
              ) : (
                <span className={styles.barState}>
                  {view.mode === "idle" ? "PROMPT" : `STAGE ${view.mode.toUpperCase()}`}
                </span>
              )}
            </div>

            <div
              className={styles.output}
              ref={outputRef}
              role="log"
              aria-label="Terminal output"
              aria-live={bootDone ? "polite" : "off"}
            >
              {!bootCleared
                ? bootStages.slice(0, bootShown).map((stage, index) => (
                    <div key={stage.label} className={styles.bootStage}>
                      <p className={styles.bootTag}>
                        <span>[{String(index).padStart(2, "0")}]</span> {stage.label}
                      </p>
                      {stage.lines.map((line) => (
                        <p key={line} className={styles.bootLine}>
                          {line}
                        </p>
                      ))}
                    </div>
                  ))
                : null}
              {lines.map((line, index) => (
                <p key={index} className={styles[`${line.kind}Line`]} data-kind={line.kind}>
                  {line.text}
                </p>
              ))}
              {!bootDone ? (
                <p className={styles.caret} aria-hidden="true">
                  ▋
                </p>
              ) : null}
            </div>
            {/* Boot-done announcement (T-03b): one polite status line, set
                when boot completes, so screen-reader users hear readiness
                without the staged boot lines being announced one by one. */}
            <p className={styles.visuallyHidden} role="status">
              {bootAnnouncement}
            </p>

            {suggestions.length ? (
              <div className={styles.suggestions} role="group" aria-label="Command suggestions">
                <span className={styles.suggestionsLabel} aria-hidden="true">
                  Complete
                </span>
                {suggestions.map((item) => (
                  <button key={item} type="button" onClick={() => chooseSuggestion(item)}>
                    {item}
                  </button>
                ))}
              </div>
            ) : null}

            <form className={styles.prompt} onSubmit={onSubmit}>
              <label className={styles.cmdLabel} htmlFor="terminal-command">
                Terminal command. Type help and press Enter, Tab completes, arrow keys
                recall history, or tap a command chip.
              </label>
              <span aria-hidden="true" className={styles.promptSign}>
                $
              </span>
              <input
                id="terminal-command"
                ref={inputRef}
                className={styles.input}
                value={command}
                onChange={(event) => {
                  if (!bootDone) skipBoot();
                  // Editing a recalled entry abandons the history walk
                  // (T-03e): the edited text is a new draft, not a stop.
                  if (historyIndex >= 0) setHistoryIndex(-1);
                  setCommand(event.target.value);
                }}
                onKeyDown={onInputKeyDown}
                placeholder={bootDone ? 'type "help"' : "booting… type to skip"}
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="send"
              />
              <span className={styles.promptCursor} aria-hidden="true" />
              <button type="submit" className={styles.run}>
                Run
              </button>
            </form>
          </section>

          <TerminalStage
            view={view}
            onOpenStation={openStationFromStage}
            onOpenResearch={openResearchFromStage}
            onOpenAperture={openApertureFromStage}
            onExit={exitFromStage}
          />
        </div>

        <nav className={styles.deck} aria-label="Command chips">
          <span className={styles.deckLabel}>Commands</span>
          {QUICK_COMMANDS.map((item) => (
            <button key={item} type="button" onClick={() => submit(item)}>
              {item}
            </button>
          ))}
        </nav>

        <nav className={styles.direct} aria-label="Direct routes">
          <span className={styles.directLabel}>Routes</span>
          <Link href="/field">Field</Link>
          <Link href="/editorial">Editorial</Link>
          <Link href="/lab">Lab</Link>
          <Link href="/research">Research</Link>
          <Link href="/profile">Profile</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/">Selector</Link>
        </nav>

        <p className={styles.footNote}>
          {site.owner} · {site.discipline} · {profileStatus}. Every command is safe:
          the terminal only navigates this site. History is kept between visits;
          Tab completes; the stage is a touch target.
        </p>
      </div>
    </div>
  );
}
