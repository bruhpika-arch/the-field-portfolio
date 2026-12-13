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
import { profileStatus } from "@/data/profile";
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
  "help                show this list",
  "whoami              identity and discipline",
  "projects            list the three research stations",
  "open <1|2|3|name>   open a station inspector (e.g. open thermal)",
  "research            go to the research index",
  "profile             go to the operator record",
  "contact             go to the open channel",
  "field|editorial|lab enter another experience",
  "switch              open the experience selector",
  "motion <mode>       set motion: auto | normal | reduced | off",
  "echo <text>         print text back",
  "clear               clear the terminal",
] as const;

export function TerminalExperience() {
  const router = useRouter();
  const { state, setMotionPreference } = useField();
  const animated = state.motion === "full" && !state.motionOff;

  const [bootCount, setBootCount] = useState(animated ? 0 : BOOT_LINES.length);
  const [bootDone, setBootDone] = useState(!animated);
  const [lines, setLines] = useState<Line[]>([]);
  const [command, setCommand] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const outputRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<number[]>([]);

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
      case "help":
        HELP.forEach((line) => print("out", line));
        break;
      case "whoami":
      case "about":
        print("out", site.owner);
        print("out", site.discipline);
        print("out", `${site.introduction} ${profileStatus}.`);
        break;
      case "projects":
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
        const byIndex = projects.find(
          (project) =>
            project.index === arg || project.index === arg.padStart(2, "0"),
        );
        const bySlug = projects.find(
          (project) =>
            project.slug === arg ||
            project.slug.includes(arg.replace(/\s+/g, "-")) ||
            project.title.toLowerCase().includes(arg),
        );
        const target = byIndex ?? bySlug;
        if (!target) {
          print("err", `no station matches "${arg}" — try: open 1, open 2, open 3`);
          break;
        }
        print("out", `opening ${target.index} ${target.title} …`);
        router.push(`/research/${target.slug}`);
        break;
      }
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
    setHistory((current) => [...current.slice(-49), value]);
    setHistoryIndex(-1);
    runCommand(value);
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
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

        <div className={styles.window} aria-label="Terminal session">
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
              Terminal command. Type help and press Enter, or use the direct controls.
            </label>
            <span aria-hidden="true" className={styles.promptSign}>$</span>
            <input
              id="terminal-command"
              className={styles.input}
              value={command}
              onChange={(event) => setCommand(event.target.value)}
              onKeyDown={onInputKeyDown}
              placeholder='help'
              autoComplete="off"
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
          {site.owner} · {site.discipline} · {profileStatus}. Arrow keys recall
          command history. Unknown commands always answer with guidance.
        </p>
      </div>
    </div>
  );
}
