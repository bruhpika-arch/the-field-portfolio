/**
 * Battery thermal modelling — research data.
 *
 * All numbers are transcribed from the repository README. The console output
 * is a repository-documented example, NOT experimental data. No time-series or
 * spatial-field datasets were supplied, so those views are marked unavailable.
 */
import type { ProjectStage } from "@/types";

export interface ThermalMaterial {
  id: "si-c" | "graphite";
  label: string;
  fullName: string;
  diffusivity: number;
  diffusivityUnit: string;
  specificHeat: number;
  specificHeatUnit: string;
  conductivity: number;
  conductivityUnit: string;
  documentedThrottle?: {
    convection: string;
    onsetSeconds: number;
    coreTemperatureC: number;
    state: string;
  };
}

export const materials: ThermalMaterial[] = [
  {
    id: "si-c",
    label: "Si-C",
    fullName: "Silicon–graphite composite anode",
    diffusivity: 2.38,
    diffusivityUnit: "×10⁻⁶ m²/s (approx.)",
    specificHeat: 900,
    specificHeatUnit: "J/(kg·K)",
    conductivity: 4.5,
    conductivityUnit: "W/(m·K)",
    documentedThrottle: {
      convection: "h = 2.5 W/(m²·K)",
      onsetSeconds: 72.34,
      coreTemperatureC: 45.01,
      state: "throttle ON",
    },
  },
  {
    id: "graphite",
    label: "Graphite",
    fullName: "Graphite anode",
    diffusivity: 3.24,
    diffusivityUnit: "×10⁻⁶ m²/s (approx.)",
    specificHeat: 700,
    specificHeatUnit: "J/(kg·K)",
    conductivity: 5.0,
    conductivityUnit: "W/(m·K)",
    documentedThrottle: {
      convection: "h = 2.5 W/(m²·K)",
      onsetSeconds: 58.12,
      coreTemperatureC: 45.03,
      state: "throttle ON",
    },
  },
];

export const thermalStages: ProjectStage[] = [
  {
    id: "framework",
    label: "01 / Framework",
    purpose: "NTGK multiscale thermal framework coupled with an explicit finite-difference solver.",
    implementation: "NTGK coupled with Explicit Finite Difference Method (EFDM).",
    technologies: ["NTGK", "EFDM"],
    evidence: "Repository README.",
  },
  {
    id: "geometry",
    label: "02 / Domain",
    purpose: "One-dimensional transverse heat conduction through an 8 mm pouch cell slab.",
    implementation: "N = 20 nodes; dz = 0.4211 mm.",
    evidence: "Repository README.",
  },
  {
    id: "source",
    label: "03 / Heat generation",
    purpose: "Volumetric heating combines ohmic, irreversible and entropic contributions.",
    implementation: "Convective boundary cooling; q_nominal = 100,000 W/m³.",
    evidence: "Repository README.",
  },
  {
    id: "scheme",
    label: "04 / Numerical setup",
    purpose: "Explicit time stepping held inside the stability limit.",
    implementation:
      "dt = 0.001892 s; documented Fourier number Fo = 0.4 (≤ 0.5 stability), but the documented dt, dz and α imply Fo≈0.025 (Si-C) / 0.035 (graphite) — a documented inconsistency; stability holds either way. Timestep set by the faster-diffusing material.",
    evidence: "Repository README.",
  },
  {
    id: "load",
    label: "05 / Heat load",
    purpose: "Fast-charge load used in the documented comparison.",
    implementation:
      "100 W fast charge; I = 10 A (4C–5C on 2500 mAh/cell × 2); R_int ≈ 0.05 Ω; q_ohm = 5 W; ~7 W total thermal load.",
    evidence: "Repository README.",
  },
  {
    id: "cooling",
    label: "06 / Cooling & throttle",
    purpose: "Compare natural convection with higher-convection cooling scenarios and apply a 45 °C throttle threshold.",
    implementation:
      "Natural convection h = 2.5 W/(m²·K) (sealed chassis); h = 6.0 W/(m²·K) mixed convection / partial spreading; h = 12.0 W/(m²·K) forced airflow / vapour chamber; throttle threshold 45 °C. No onset published for h ≥ 6.0 W/(m²·K).",
    evidence: "Repository README.",
  },
];

export const thermalConditions = [
  "1D transverse conduction through an 8 mm pouch cell slab.",
  "N = 20 nodes; dz = 0.4211 mm; dt = 0.001892 s; documented Fo = 0.4 (≤ 0.5 stability) — the documented dt, dz and α imply Fo≈0.025 (Si-C) / 0.035 (graphite), a documented inconsistency; stability holds either way.",
  "Timestep set by the faster-diffusing material.",
  "Volumetric heat generation: ohmic + irreversible + entropic; q_nominal = 100,000 W/m³.",
  "100 W fast charge; I = 10 A (4C–5C on 2500 mAh/cell × 2); R_int ≈ 0.05 Ω; q_ohm = 5 W; ~7 W total thermal load.",
  "Convective boundary cooling; throttle threshold 45 °C.",
  "h = 6.0 W/(m²·K): mixed convection / partial spreading.",
  "h = 12.0 W/(m²·K): forced airflow / vapour chamber.",
  "No onset published for h ≥ 6.0 W/(m²·K).",
];

export const coolingScenarios = [
  { id: "natural", label: "Natural convection", value: "h = 2.5 W/(m²·K)", note: "sealed chassis" },
  {
    id: "mixed",
    label: "Mixed convection / partial spreading",
    value: "h = 6.0 W/(m²·K)",
    note: "documented condition; no onset published for h ≥ 6.0 W/(m²·K)",
  },
  {
    id: "forced",
    label: "Forced airflow / vapour chamber",
    value: "h = 12.0 W/(m²·K)",
    note: "documented condition; no onset published for h ≥ 6.0 W/(m²·K)",
  },
];

export interface ThermalBarDataset {
  id: string;
  title: string;
  unit: string;
  provenance: string;
  series: { label: string; value: number }[];
  note?: string;
  kind: "property" | "documented-output";
}

/**
 * The only plotted values: documented material properties and documented
 * example console output. Each dataset carries its provenance inline.
 */
export const documentedThermalDatasets: ThermalBarDataset[] = [
  {
    id: "diffusivity",
    title: "Thermal diffusivity",
    unit: "×10⁻⁶ m²/s (approx.)",
    kind: "property",
    provenance: "Repository README — documented material properties",
    series: [
      { label: "Si-C", value: 2.38 },
      { label: "Graphite", value: 3.24 },
    ],
    note: "README marks both diffusivities as approximate.",
  },
  {
    id: "specific-heat",
    title: "Specific heat",
    unit: "J/(kg·K)",
    kind: "property",
    provenance: "Repository README — documented material properties",
    series: [
      { label: "Si-C", value: 900 },
      { label: "Graphite", value: 700 },
    ],
  },
  {
    id: "conductivity",
    title: "Thermal conductivity",
    unit: "W/(m·K)",
    kind: "property",
    provenance: "Repository README — documented material properties",
    series: [
      { label: "Si-C", value: 4.5 },
      { label: "Graphite", value: 5.0 },
    ],
  },
  {
    id: "throttle-onset",
    title: "Throttle onset, natural convection",
    unit: "s",
    kind: "documented-output",
    provenance: "Repository README — documented example console output, not experimental data",
    series: [
      { label: "Si-C", value: 72.34 },
      { label: "Graphite", value: 58.12 },
    ],
    note: "At h = 2.5 W/(m²·K). No onset time is documented for h ≥ 6.0 W/(m²·K).",
  },
];

export interface UnavailableThermalSeries {
  id: string;
  title: string;
  reason: string;
}

export const unavailableThermalSeries: UnavailableThermalSeries[] = [
  {
    id: "temperature-time",
    title: "Temperature versus time",
    reason:
      "No temperature-versus-time dataset was supplied with the repository documentation. A curve would have to be invented, so it is not drawn.",
  },
  {
    id: "spatial-field",
    title: "Spatial temperature distribution",
    reason:
      "The README documents the nodal scheme but supplies no recorded temperature field. A spatial heat map would have to be invented, so it is not drawn.",
  },
  {
    id: "forced-onset",
    title: "Throttle onset under forced cooling",
    reason:
      "The h = 6.0 W/(m²·K) mixed-convection / partial-spreading scenario and the h = 12.0 W/(m²·K) forced-airflow / vapour-chamber scenario are described, but no onset time is published for h ≥ 6.0 W/(m²·K); no value is estimated here.",
  },
  {
    id: "intermediate-si-c-fractions",
    title: "Intermediate Si-C fractions / blended anodes",
    reason:
      "No intermediate Si-C fraction or blended-anode dataset was supplied with the repository documentation. No value is estimated or interpolated here.",
  },
];

/**
 * Documented values used as annotations on the illustrative cross-section.
 * The drawing itself is schematic; none of these fields is a measured spatial
 * temperature field.
 */
export const thermalGeometryAnnotations = {
  slab: "8 mm pouch cell slab",
  nodes: "N = 20 nodes",
  spacing: "dz = 0.4211 mm",
  timestep: "dt = 0.001892 s",
  fourier:
    "Fo = 0.4 documented (≤ 0.5 stability); documented dt/dz/α imply Fo≈0.025 (Si-C) / 0.035 (graphite) — documented inconsistency, stability holds",
  heatLoad: "100 W fast charge · I = 10 A",
  threshold: "45 °C throttle threshold",
  convectionNatural: "h = 2.5 W/(m²·K)",
  convectionMixed: "h = 6.0 W/(m²·K)",
  convectionForced: "h = 12.0 W/(m²·K)",
  illustrativeNote:
    "Illustrative geometry — no spatial temperature-field data was supplied. Cross-section strata and node marks are schematic; no spatial temperature field is shown.",
} as const;

/**
 * Related ongoing work — deliberately kept separate from this repository route.
 */
export const relatedAgingProject = {
  title: "Battery Aging Simulation: Si-C vs Graphite Anodes (PyBaMM)",
  period: "Jul 2026–present",
  description: "DFN, SEI ageing, an explicit finite-difference thermal solver and BMS Schmitt-trigger feedback.",
  caveat: "Ongoing related work described in the CV; not conflated with the Thermal_throttling_comparison repository.",
};
