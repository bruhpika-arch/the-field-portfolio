import type { ProjectSlug } from "@/types";
import { projects } from "@/data/projects";

/**
 * Terminal V2 command language. Pure data and pure functions only: the
 * component owns state, routing and rendering; this module owns what a
 * command means, what it completes to and what it suggests.
 */

export type TerminalView =
  | { mode: "idle" }
  | { mode: "research" }
  | { mode: "station"; slug: ProjectSlug }
  | { mode: "aperture"; inspect: boolean };

export const IDLE_VIEW: TerminalView = { mode: "idle" };

export function viewParam(view: TerminalView): string | null {
  switch (view.mode) {
    case "idle":
      return null;
    case "research":
      return "research";
    case "station":
      return view.slug;
    case "aperture":
      return view.inspect ? "inspect" : "aperture";
  }
}

export function viewFromParam(param: string | null): TerminalView {
  if (!param) return IDLE_VIEW;
  if (param === "research") return { mode: "research" };
  if (param === "aperture") return { mode: "aperture", inspect: false };
  if (param === "inspect") return { mode: "aperture", inspect: true };
  const project = projects.find((item) => item.slug === param);
  return project ? { mode: "station", slug: project.slug } : IDLE_VIEW;
}

export function viewTitle(view: TerminalView): string {
  if (view.mode === "research") return "Research index";
  if (view.mode === "aperture") return view.inspect ? "Aperture inspection" : "Aperture assembly";
  if (view.mode === "station") {
    return projects.find((item) => item.slug === view.slug)?.title ?? "Station";
  }
  return "Workbench";
}

export interface CommandSpec {
  name: string;
  aliases: readonly string[];
  args?: readonly string[];
  group: "index" | "record" | "move" | "system";
  summary: string;
}

export const COMMANDS: readonly CommandSpec[] = [
  { name: "help", aliases: ["h", "?"], args: ["open", "research", "aperture", "theme", "motion"], group: "system", summary: "command list; help <command> for one entry" },
  { name: "about", aliases: ["whoami", "identity"], group: "record", summary: "operator and discipline" },
  { name: "research", aliases: ["stations", "projects", "ls", "list"], group: "index", summary: "research index in the stage" },
  { name: "open", aliases: ["o"], args: ["research", "parallm", "cheme", "thermal", "aperture"], group: "index", summary: "open a view: open research | open parallm" },
  { name: "cat", aliases: ["show", "read"], args: ["1", "2", "3", "parallm", "cheme", "thermal"], group: "index", summary: "read a station summary in the log" },
  { name: "skills", aliases: ["capabilities"], group: "record", summary: "technical capabilities" },
  { name: "experience", aliases: ["work"], group: "record", summary: "research and engineering experience" },
  { name: "profile", aliases: ["operator", "record"], group: "record", summary: "operator record here; goto profile for the route" },
  { name: "education", aliases: [], group: "record", summary: "degree, institution, grade" },
  { name: "interests", aliases: [], group: "record", summary: "research interests" },
  { name: "contact", aliases: ["email", "links", "socials"], group: "record", summary: "email and profile links" },
  { name: "visualize", aliases: ["visualise", "viz"], args: ["aperture"], group: "index", summary: "assemble the aperture in the stage" },
  { name: "inspect", aliases: ["probe"], args: ["aperture"], group: "index", summary: "rotate and read the aperture" },
  { name: "goto", aliases: ["go", "cd"], args: ["field", "editorial", "lab", "terminal", "selector", "research", "profile", "contact", "home"], group: "move", summary: "navigate to a real route" },
  { name: "field", aliases: [], group: "move", summary: "enter THE FIELD" },
  { name: "editorial", aliases: [], group: "move", summary: "enter THE EDITORIAL" },
  { name: "lab", aliases: [], group: "move", summary: "enter THE LAB" },
  { name: "terminal", aliases: [], group: "move", summary: "already here" },
  { name: "switch", aliases: ["selector", "home"], group: "move", summary: "open the experience selector" },
  { name: "resume", aliases: ["cv"], group: "move", summary: "CV location and profile route" },
  { name: "theme", aliases: ["display"], args: ["night", "contrast"], group: "system", summary: "night | contrast" },
  { name: "motion", aliases: [], args: ["auto", "normal", "reduced", "off"], group: "system", summary: "auto | normal | reduced | off" },
  { name: "date", aliases: ["time"], group: "system", summary: "current date and time" },
  { name: "echo", aliases: [], group: "system", summary: "print text back" },
  { name: "clear", aliases: ["cls"], group: "system", summary: "clears the log and boot transcript; history and stage stay" },
  { name: "exit", aliases: ["quit", "q", "close"], group: "system", summary: "leave the stage, or the experience" },
];

const LOOKUP = new Map<string, CommandSpec>();
for (const spec of COMMANDS) {
  LOOKUP.set(spec.name, spec);
  for (const alias of spec.aliases) LOOKUP.set(alias, spec);
}

export function canonicalVerb(verb: string): string {
  return LOOKUP.get(verb.toLowerCase())?.name ?? verb.toLowerCase();
}

export function specFor(verb: string): CommandSpec | undefined {
  return LOOKUP.get(verb.toLowerCase());
}

export interface ParsedCommand {
  verb: string;
  arg: string;
  raw: string;
}

export function parseInput(raw: string): ParsedCommand {
  const trimmed = raw.trim();
  const [first = "", ...rest] = trimmed.split(/\s+/);
  return {
    verb: canonicalVerb(first),
    arg: rest.join(" ").toLowerCase(),
    raw: trimmed,
  };
}

export const OPEN_TARGETS = ["research", "parallm", "cheme", "thermal", "aperture"] as const;

const STATION_ALIASES: Record<string, ProjectSlug> = {
  parallm: "parallm-pybamm",
  pybamm: "parallm-pybamm",
  evidence: "parallm-pybamm",
  provenance: "parallm-pybamm",
  cheme: "cheme-llm",
  rag: "cheme-llm",
  knowledge: "cheme-llm",
  engine: "cheme-llm",
  thermal: "battery-thermal",
  battery: "battery-thermal",
  heat: "battery-thermal",
  specimen: "battery-thermal",
};

export function resolveStation(argRaw: string) {
  const arg = argRaw.trim().toLowerCase();
  if (!arg) return null;
  const byIndex = projects.find(
    (project) => project.index === arg || project.index === arg.padStart(2, "0"),
  );
  if (byIndex) return byIndex;
  const alias = STATION_ALIASES[arg];
  if (alias) return projects.find((project) => project.slug === alias) ?? null;
  return (
    projects.find(
      (project) =>
        project.slug === arg ||
        project.slug.includes(arg.replace(/\s+/g, "-")) ||
        project.title.toLowerCase().includes(arg) ||
        project.station.toLowerCase().includes(arg),
    ) ?? null
  );
}

/** Short tokens accepted for a station, used by completion and help. */
export function stationTokens(slug: ProjectSlug): string[] {
  const project = projects.find((item) => item.slug === slug);
  if (!project) return [];
  const aliases = Object.entries(STATION_ALIASES)
    .filter(([, target]) => target === slug)
    .map(([alias]) => alias);
  return [project.index, ...aliases, project.slug];
}

export function argCandidates(verb: string): string[] {
  const spec = specFor(verb);
  if (!spec) return [];
  if (spec.name === "open") {
    return ["research", ...projects.flatMap((project) => stationTokens(project.slug)), "aperture"];
  }
  if (spec.args) return [...spec.args];
  return [];
}

export function commonPrefix(values: readonly string[]): string {
  if (!values.length) return "";
  let prefix = values[0];
  for (const value of values.slice(1)) {
    while (prefix && !value.startsWith(prefix)) prefix = prefix.slice(0, -1);
    if (!prefix) return "";
  }
  return prefix;
}

export interface Completion {
  value: string;
  candidates: string[];
}

/**
 * Tab completion. A single match completes fully; several matches complete to
 * their shared prefix and expose the candidate list for a second Tab (or the
 * suggestion strip on touch).
 */
export function complete(value: string): Completion {
  const argMatch = value.match(/^(\S+)\s+(\S*)$/);
  if (argMatch) {
    const [, verb, partial] = argMatch;
    const candidates = argCandidates(verb).filter((candidate) =>
      candidate.startsWith(partial.toLowerCase()),
    );
    if (!candidates.length) return { value, candidates: [] };
    if (candidates.length === 1) {
      return { value: `${verb} ${candidates[0]} `, candidates };
    }
    const prefix = commonPrefix(candidates);
    return {
      value: prefix.length > partial.length ? `${verb} ${prefix}` : value,
      candidates,
    };
  }
  if (!value) return { value, candidates: [] };
  // Verb completion prefers canonical names; aliases still execute when typed
  // in full, but must not make `op` ambiguous between open and operator.
  const candidates = COMMANDS.map((spec) => spec.name)
    .filter((name) => name.startsWith(value.toLowerCase()))
    .sort();
  if (!candidates.length) return { value, candidates: [] };
  if (candidates.length === 1) {
    const spec = LOOKUP.get(candidates[0]);
    const needsArg = Boolean(spec?.args?.length) || spec?.name === "open" || spec?.name === "echo";
    return { value: needsArg ? `${candidates[0]} ` : candidates[0], candidates };
  }
  const prefix = commonPrefix(candidates);
  return {
    value: prefix.length > value.length ? prefix : value,
    candidates,
  };
}

function distance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const grid = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => (row === 0 ? col : col === 0 ? row : 0)),
  );
  for (let row = 1; row < rows; row += 1) {
    for (let col = 1; col < cols; col += 1) {
      const cost = a[row - 1] === b[col - 1] ? 0 : 1;
      grid[row][col] = Math.min(
        grid[row - 1][col] + 1,
        grid[row][col - 1] + 1,
        grid[row - 1][col - 1] + cost,
      );
    }
  }
  return grid[a.length][b.length];
}

/** Ranked suggestions for a partial line: prefix first, then near-misses. */
export function suggest(value: string, limit = 5): string[] {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return [];
  const argMatch = trimmed.match(/^(\S+)\s+(\S*)$/);
  const pool = argMatch ? argCandidates(argMatch[1]) : [...new Set(LOOKUP.keys())];
  const partial = argMatch ? argMatch[2] : trimmed;
  const scored = pool
    .map((candidate) => {
      const lower = candidate.toLowerCase();
      if (lower === partial) return { candidate, score: 0 };
      if (lower.startsWith(partial)) return { candidate, score: 1 };
      if (lower.includes(partial)) return { candidate, score: 2 + lower.indexOf(partial) * 0.01 };
      const d = distance(lower, partial);
      return { candidate, score: d <= 2 ? 10 + d : Number.POSITIVE_INFINITY };
    })
    .filter((item) => Number.isFinite(item.score))
    .sort((a, b) => a.score - b.score || a.candidate.localeCompare(b.candidate));
  return [...new Set(scored.map((item) => item.candidate))].slice(0, limit);
}

/**
 * Arguments shown in help for a spec. `open` has more working tokens than its
 * short spec list (every station token completes too), so its help derives
 * from argCandidates("open") — the same list completion offers. All other
 * commands list every declared arg; nothing is truncated.
 */
function helpArgs(spec: CommandSpec): string[] {
  if (spec.name === "open") return [...new Set(argCandidates("open"))];
  return spec.args ? [...spec.args] : [];
}

export function helpLines(): string[] {
  const groups: Array<[CommandSpec["group"], string]> = [
    ["index", "index and instruments"],
    ["record", "operator record"],
    ["move", "move"],
    ["system", "system"],
  ];
  const lines: string[] = [];
  for (const [group, label] of groups) {
    lines.push(`— ${label} —`);
    for (const spec of COMMANDS.filter((item) => item.group === group)) {
      const args = helpArgs(spec);
      const rendered = args.length ? ` ${args.map((arg) => `<${arg}>`).join(" | ")}` : "";
      lines.push(`${(spec.name + rendered).padEnd(28)} ${spec.summary}`);
    }
  }
  lines.push("Tab completes · ↑↓ recalls history · the stage controls are touch targets");
  return lines;
}

export function helpFor(topic: string): string | null {
  const spec = specFor(topic);
  if (!spec) return null;
  const aliases = spec.aliases.length ? ` · aliases: ${spec.aliases.join(", ")}` : "";
  const args = helpArgs(spec);
  return `${spec.name}${args.length ? ` ${args.map((arg) => `<${arg}>`).join(" | ")}` : ""}${aliases} — ${spec.summary}`;
}
