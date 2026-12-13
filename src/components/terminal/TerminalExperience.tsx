"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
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
import styles from "./terminal.module.css";

interface Line {
  kind: "boot" | "in" | "out" | "err";
  text: string;
}

const BOOT_LINES = [
  "HBK FIELD SYSTEM — terminal experience",
  `operator: ${site.owner}`,
  `discipline: ${site.discipline}`,
  "loading shared portfolio record … ok",
  "3 research stations indexed · profile, capabilities and contact loaded",
  'type "help" for commands, or use the direct controls below.',
] as const;

const HELP = [
  "— explore —",
  "whoami              identity and discipline",
  "projects            list the three research stations (alias: ls, stations)",
  "cat <1|2|3|name>    read a station summary here (alias: show)",
  "open <1|2|3|name>   open a station inspector (e.g. open thermal)",
  "skills              technical capabilities",
  "education           degree, institution, grade",
  "experience          research internships",
  "interests           research interests",
  "email               contact and profile links",
  "resume              CV location (opens the profile record)",
  "— move —",
  "goto <place>        field | editorial | lab | research | profile | contact",
  "research|profile|contact   go directly",
  "field|editorial|lab enter another experience",
  "switch              open the experience selector",
  "— system —",
  "motion <mode>       auto | normal | reduced | off (no arg: show current)",
  "help <command>      explain one command",
  "date                current date and time",
  "echo <text>         print text back",
  "clear               clear the terminal",
  "Tab completes commands and arguments · ↑↓ recall history",
] as const;

const COMMANDS = [
  "help", "whoami", "about", "projects", "stations", "list", "ls",
  "cat", "show", "open", "skills", "capabilities", "education",
  "experience", "interests", "email", "links", "resume", "cv",
  "goto", "research", "profile", "contact", "field", "editorial",
  "lab", "terminal", "switch", "selector", "exit", "quit",
  "motion", "date", "echo", "clear",
] as const;

const ARG_CANDIDATES: Partial<Record<string, readonly string[]>> = {
  open: ["1", "2", "3", "parallm", "cheme", "thermal"],
  cat: ["1", "2", "3", "parallm", "cheme", "thermal"],
  show: ["1", "2", "3", "parallm", "cheme", "thermal"],
  goto: ["field", "editorial", "lab", "terminal", "research", "profile", "contact", "home"],
  motion: ["auto", "normal", "reduced", "off"],
};

const VERBS_WITH_ARG = new Set(["open", "cat", "show", "goto", "motion", "help", "echo"]);

function commonPrefix(values: string[]): string {
  if (!values.length) return "";
  let prefix = values[0];
  for (const value of values.slice(1)) {
    while (!value.startsWith(prefix)) {
      prefix = prefix.slice(0, -1);
      if (!prefix) return "";
    }
  }
  return prefix;
}

function findStation(argRaw: string) {
  const arg = argRaw.trim().toLowerCase();
  if (!arg) return null;
  return (
    projects.find(
      (project) =>
        project.index === arg || project.index === arg.padStart(2, "0"),
    ) ??
    projects.find(
      (project) =>
        project.slug === arg ||
        project.slug.includes(arg.replace(/\s+/g, "-")) ||
        project.title.toLowerCase().includes(arg) ||
        project.station.toLowerCase().includes(arg),
    ) ??
    null
  );
}

const HISTORY_KEY = "field:terminal-history";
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

export function TerminalExperience() {
  const router = useRouter();
  const { state, setMotionPreference } = useField();
  const animated = state.motion === "full" && !state.motionOff;

  const [bootCount, setBootCount] = useState(animated ? 0 : BOOT_LINES.length);
  const [bootDone, setBootDone] = useState(!animated);
  const [lines, setLines] = useState<Line[]>([]);
  const [command, setCommand] = useState("");
  const [history, setHistory] = useState<string[]>(loadHistory);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timersRef = useRef<number[]>([]);
  const lastTabRef = useRef<{ value: string; at: number }>({ value: "", at: 0 });

  // A terminal is usable when typing goes to it: focus on load (fine
  // pointers only — mobile keyboards should not auto-open), and any click
  // inside the window returns focus to the prompt.
  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, []);

  const focusInput = () => inputRef.current?.focus({ preventScroll: true });

  // Boot sequence: restrained, line-by-line, instantly skippable, and
  // completely instant in REDUCED/OFF. Interruptible from the input too.
  useEffect(() => {
    if (!animated) return;
    BOOT_LINES.forEach((_, index) => {
      timersRef.current.push(
        window.setTimeout(() => {
          setBootCount(index + 1);
          if (index === BOOT_LINES.length - 1) setBootDone(true);
        }, 360 * (index + 1)),
      );
    });
    return () => {
      timersRef.current.forEach((timer) => window.clearTimeout(timer));
      timersRef.current = [];
    };
  }, [animated]);

  const skipBoot = () => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
    setBootCount(BOOT_LINES.length);
    setBootDone(true);
  };

  useEffect(() => {
    const node = outputRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [lines, bootCount]);

  const print = (kind: Line["kind"], text: string) =>
    setLines((current) => [...current.slice(-120), { kind, text }]);

  const runCommand = (raw: string) => {
    const input = raw.trim();
    print("in", `$ ${input}`);
    if (!input) return;
    const [verb, ...rest] = input.split(/\s+/);
    const arg = rest.join(" ").toLowerCase();

    switch (verb.toLowerCase()) {
      case "help": {
        if (arg) {
          const topic = HELP.find((line) => line.startsWith(arg));
          if (topic) print("out", topic);
          else if ((COMMANDS as readonly string[]).includes(arg)) {
            print("out", `${arg} — type it and press Enter; "help" lists everything.`);
          } else {
            print("err", `no help topic "${arg}" — try one of: ${COMMANDS.slice(0, 8).join(", ")}, …`);
          }
          break;
        }
        HELP.forEach((line) => print("out", line));
        break;
      }
      case "whoami":
      case "about":
        print("out", site.owner);
        print("out", site.discipline);
        print("out", `${site.introduction} ${profileStatus}.`);
        break;
      case "projects":
      case "stations":
      case "list":
      case "ls":
        projects.forEach((project) =>
          print(
            "out",
            `${project.index}  ${project.title} — ${project.subtitle}`,
          ),
        );
        print("out", 'open one with: open <1|2|3> or open <name>');
        break;
      case "open": {
        const target = findStation(arg);
        if (!target) {
          print("err", `no station matches "${arg}" — try: open 1, open 2, open 3`);
          break;
        }
        print("out", `opening ${target.index} ${target.title} …`);
        router.push(`/research/${target.slug}`);
        break;
      }
      case "cat":
      case "show": {
        const target = findStation(arg);
        if (!target) {
          print("err", `no station matches "${arg}" — try: cat 1, cat 2, cat 3`);
          break;
        }
        print("out", `${target.index}  ${target.title} — ${target.subtitle}`);
        print("out", target.summary);
        print("out", `tools: ${target.tools.join(", ")}`);
        print("out", `open it with: open ${target.index}`);
        break;
      }
      case "skills":
      case "capabilities":
        capabilities.forEach((group) =>
          print("out", `${group.title} — ${group.items.join(", ")}`),
        );
        break;
      case "education":
        print("out", `${education.degree} — ${education.institution}`);
        print("out", `${education.period} · ${education.grade}`);
        break;
      case "experience":
      case "work":
        experience.forEach((entry) =>
          print(
            "out",
            `${entry.index}  ${entry.organisation} — ${entry.role} (${entry.period})`,
          ),
        );
        break;
      case "interests":
        print("out", researchInterests.join(", "));
        break;
      case "email":
      case "links":
      case "socials":
        print("out", `email: ${site.email}`);
        print("out", `github: ${site.github}`);
        print("out", `linkedin: ${site.linkedin}`);
        break;
      case "resume":
      case "cv":
        print("out", "PDF CV: /cv/harshith-bhardwaz-kenkari-cv.pdf");
        print("out", "opening the profile record (print view + download) …");
        router.push("/profile");
        break;
      case "date":
        print("out", new Date().toString());
        break;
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
          print("err", `unknown place "${dest}" — try: field, editorial, lab, research, profile, contact, home`);
        }
        break;
      }
      case "sudo":
        print("err", "nice try — this terminal is read-only by design, and every command already works without it.");
        break;
      case "research":
        print("out", "opening the research index …");
        router.push("/research");
        break;
      case "profile":
        print("out", "opening the operator record …");
        router.push("/profile");
        break;
      case "contact":
        print("out", "opening the open channel …");
        router.push("/contact");
        break;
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
      case "selector":
      case "exit":
      case "quit":
        print("out", "opening the experience selector …");
        requestExperienceTransition("/", "the experience selector");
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
      case "echo":
        print("out", rest.join(" "));
        break;
      case "clear":
        setLines([]);
        break;
      default:
        print(
          "err",
          `command not found: ${verb} — type "help" for the command list, or use the direct controls.`,
        );
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!bootDone) skipBoot();
    const value = command;
    setCommand("");
    const nextHistory = value.trim()
      ? [...history.slice(-49), value]
      : history;
    setHistory(nextHistory);
    setHistoryIndex(-1);
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
    } catch {
      // Blocked storage: in-memory history still works this visit.
    }
    runCommand(value);
  };

  const complete = () => {
    const value = command;
    const now = performance.now();
    const doubleTab =
      lastTabRef.current.value === value && now - lastTabRef.current.at < 800;
    lastTabRef.current = { value, at: now };

    const argMatch = value.match(/^(\S+)\s+(\S*)$/);
    if (argMatch) {
      const [, verb, partial] = argMatch;
      const candidates = (ARG_CANDIDATES[verb.toLowerCase()] ?? []).filter((c) =>
        c.startsWith(partial.toLowerCase()),
      );
      if (!candidates.length) return;
      if (candidates.length === 1) {
        setCommand(`${verb} ${candidates[0]} `);
      } else {
        const prefix = commonPrefix(candidates);
        if (prefix.length > partial.length) {
          setCommand(`${verb} ${prefix}`);
        } else if (doubleTab) {
          print("out", candidates.join("  "));
        }
      }
      return;
    }
    const matches = COMMANDS.filter((c) => c.startsWith(value.toLowerCase()));
    if (!matches.length || !value) return;
    if (matches.length === 1) {
      const done = matches[0];
      setCommand(VERBS_WITH_ARG.has(done) ? `${done} ` : done);
    } else {
      const prefix = commonPrefix([...matches]);
      if (prefix.length > value.length) {
        setCommand(prefix);
      } else if (doubleTab) {
        print("out", matches.join("  "));
      }
    }
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Tab") {
      event.preventDefault();
      complete();
      return;
    }
    if (event.key === "ArrowUp" && history.length) {
      event.preventDefault();
      const next = historyIndex < 0 ? history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(next);
      setCommand(history[next]);
    }
    if (event.key === "ArrowDown" && historyIndex >= 0) {
      event.preventDefault();
      const next = historyIndex + 1;
      if (next >= history.length) {
        setHistoryIndex(-1);
        setCommand("");
      } else {
        setHistoryIndex(next);
        setCommand(history[next]);
      }
    }
  };

  return (
    <div className={styles.terminalPage}>
      <SectionSync section="terminal" />
      <div className={styles.shell}>
        <header className={styles.head}>
          <p className={styles.eyebrow}>THE TERMINAL / HBK@FIELD</p>
          <h1 className={styles.title}>Terminal</h1>
          <p className={styles.lede}>
            The same portfolio record, driven by commands. Everything below
            works — and every command has a direct control beside it.
          </p>
          {!bootDone ? (
            <button type="button" className={styles.skip} onClick={skipBoot}>
              Skip boot sequence
            </button>
          ) : null}
        </header>

        <div className={styles.window} aria-label="Terminal session" onClick={focusInput}>
          <div className={styles.bar} aria-hidden="true">
            <span>hb k@field: ~</span>
            <span>bash — 80×24</span>
          </div>
          <div className={styles.output} ref={outputRef} role="log" aria-label="Terminal output">
            {BOOT_LINES.slice(0, bootCount).map((line, index) => (
              <p key={index} className={styles.bootLine}>
                {line}
              </p>
            ))}
            {lines.map((line, index) => (
              <p
                key={index}
                className={
                  line.kind === "in"
                    ? styles.inLine
                    : line.kind === "err"
                      ? styles.errLine
                      : styles.outLine
                }
              >
                {line.text}
              </p>
            ))}
            {!bootDone ? <p className={styles.caret} aria-hidden="true">▋</p> : null}
          </div>
          <form className={styles.prompt} onSubmit={onSubmit}>
            <label className={styles.cmdLabel} htmlFor="terminal-command">
              Terminal command. Type help and press Enter, Tab completes, arrow keys recall history, or use the direct controls.
            </label>
            <span aria-hidden="true" className={styles.promptSign}>$</span>
            <input
              id="terminal-command"
              ref={inputRef}
              className={styles.input}
              value={command}
              onChange={(event) => {
                if (!bootDone) skipBoot();
                lastTabRef.current = { value: "", at: 0 };
                setCommand(event.target.value);
              }}
              onKeyDown={onInputKeyDown}
              placeholder={bootDone ? 'type "help" — Tab completes, ↑↓ history' : "booting… type to skip"}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
            <button type="submit" className={styles.run}>
              Run
            </button>
          </form>
        </div>

        <nav className={styles.direct} aria-label="Direct controls (no commands required)">
          <span className={styles.directLabel}>Direct controls —</span>
          <Link href="/field">Field</Link>
          <Link href="/editorial">Editorial</Link>
          <Link href="/lab">Lab</Link>
          <Link href="/research">Research</Link>
          <Link href="/profile">Profile</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/">Selector</Link>
        </nav>

        <p className={styles.footNote}>
          {site.owner} · {site.discipline} · {profileStatus}. Click anywhere in
          the terminal to type. Arrow keys recall history (saved between
          visits), Tab completes. Unknown commands always answer with guidance.
        </p>
      </div>
    </div>
  );
}
