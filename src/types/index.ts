/** Shared domain types — owned by the manager. Do not edit without coordination. */

export type Section =
  | "field"
  | "research"
  | "profile"
  | "contact"
  | "selector"
  | "editorial"
  | "terminal"
  | "lab";

/** V4 selectable experiences (see `src/data/experiences.ts`). */
export type ExperienceId = "field" | "editorial" | "terminal" | "lab";
export type ProjectSlug = "parallm-pybamm" | "cheme-llm" | "battery-thermal";
export type StationId = ProjectSlug | "aperture";
export type SceneMode = "field" | "stations" | "inspector" | "quiet";
/** Effective motion state after the preference has been resolved. */
export type MotionSetting = "full" | "reduced";
/** User choice: follow the OS, force a state, or disable canvas/effects entirely. */
export type MotionPreference = "auto" | "normal" | "reduced" | "off";
/** Scroll-narrative bands: THRESHOLD, OBSERVATION, CALIBRATION, STATIONS, PROFILE, SIGNAL. */
export type MotionPhase = 0 | 1 | 2 | 3 | 4 | 5;
export type MediaMode = "desktop" | "tablet" | "mobile";

/** V3 effect identifiers — stable across scene, lab and QA proof. */
export type V3EffectId =
  | "liquid"
  | "flythrough"
  | "momentum"
  | "disintegration"
  | "genie"
  | "flip"
  | "tunnel"
  | "clip"
  | "carousel"
  | "swarm";

/** The eight choreographed cursor roles in FX-10 / Swarm Construction. */
export type SwarmAgentId =
  | "structure"
  | "type"
  | "geometry"
  | "data"
  | "research"
  | "signal"
  | "cartographer"
  | "supervisor";

export interface ProjectLink {
  label: string;
  href: string;
  kind: "repo" | "demo" | "docs" | "model" | "external";
}

export interface ProjectStage {
  id: string;
  label: string;
  purpose: string;
  implementation?: string;
  technologies?: string[];
  evidence?: string;
  caveat?: string;
}

export interface ProjectResult {
  statement: string;
  source: string;
  caveat?: string;
}

export interface DataProvenance {
  status: "available" | "documented" | "unavailable";
  note: string;
  sourceUrl?: string;
}

export interface Project {
  slug: ProjectSlug;
  index: string;
  station: string;
  title: string;
  subtitle: string;
  summary: string;
  tags: string[];
  overview: string[];
  methodology: string[];
  tools: string[];
  stages: ProjectStage[];
  results: ProjectResult[];
  links: ProjectLink[];
  visualizer: "evidence-network" | "knowledge-engine" | "thermal-field";
  dataProvenance: DataProvenance;
  limitations: string[];
}

export interface FieldState {
  section: Section;
  activeStation: ProjectSlug | null;
  hovered: StationId | null;
  selected: StationId | null;
  inspectorOpen: boolean;
  /** Resolved setting consumed by renderers. */
  motion: MotionSetting;
  /** The visitor's chosen AUTO/NORMAL/REDUCED/OFF preference. */
  motionPreference: MotionPreference;
  /** True when the visitor chose OFF: no canvas/effects, full static DOM. */
  motionOff: boolean;
  media: MediaMode;
  calibrationDone: boolean;
  sceneMode: SceneMode;
  scrollProgress: number;
}
