"use client";

import * as THREE from "three";
import { tokens } from "@/lib/tokens";

/** Pure buffer-geometry builders. Callers own and dispose everything returned here. */

type Vec3 = [number, number, number];

const DEG = Math.PI / 180;

function pushSegment(
  target: number[],
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
): void {
  target.push(ax, ay, az, bx, by, bz);
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function lineGeometry(positions: number[], colors?: number[]): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  if (colors) geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

export interface ArcBandSpec {
  radius: number;
  start: number;
  end: number;
  width: number;
  depth: number;
  bevel?: number;
  steps?: number;
}

/**
 * A partial gimbal band: a rectangular cross-section extruded along an arc with
 * chamfered edges and real end caps. Never a full ring — callers supply a sweep
 * shorter than 360°. Flat normals give machined specular breaks instead of a
 * continuous shine.
 */
export function createArcBandGeometry(spec: ArcBandSpec): THREE.BufferGeometry {
  const { radius, start, end, width, depth } = spec;
  const bevel = Math.min(spec.bevel ?? 0.016, width * 0.2, depth * 0.2);
  const steps = spec.steps ?? Math.max(20, Math.round(Math.abs(end - start) / 2.6));
  const w = width / 2;
  const d = depth / 2;
  const b = bevel;

  // Chamfered rectangle in (radial, depth) space.
  const profile: Array<[number, number]> = [
    [-w + b, -d],
    [w - b, -d],
    [w, -d + b],
    [w, d - b],
    [w - b, d],
    [-w + b, d],
    [-w, d - b],
    [-w, -d + b],
  ];

  const at = (angle: number, u: number, v: number): Vec3 => [
    Math.cos(angle) * (radius + u),
    Math.sin(angle) * (radius + u),
    v,
  ];

  const positions: number[] = [];
  const tri = (a: Vec3, b2: Vec3, c: Vec3) => {
    positions.push(a[0], a[1], a[2], b2[0], b2[1], b2[2], c[0], c[1], c[2]);
  };

  for (let i = 0; i < steps; i += 1) {
    const a0 = (start + ((end - start) * i) / steps) * DEG;
    const a1 = (start + ((end - start) * (i + 1)) / steps) * DEG;
    for (let j = 0; j < profile.length; j += 1) {
      const k = (j + 1) % profile.length;
      const p0 = at(a0, profile[j][0], profile[j][1]);
      const p1 = at(a1, profile[j][0], profile[j][1]);
      const p2 = at(a1, profile[k][0], profile[k][1]);
      const p3 = at(a0, profile[k][0], profile[k][1]);
      tri(p0, p1, p2);
      tri(p0, p2, p3);
    }
  }

  // Two visible end caps. The fan centre is inset so the cap reads as machined metal.
  for (const degrees of [start, end]) {
    const angle = degrees * DEG;
    const centre = at(angle, 0, 0);
    for (let j = 0; j < profile.length; j += 1) {
      const k = (j + 1) % profile.length;
      tri(centre, at(angle, profile[j][0], profile[j][1]), at(angle, profile[k][0], profile[k][1]));
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export interface TickArcSpec {
  centre: Vec3;
  radius: number;
  start: number;
  end: number;
  step: number;
  majorEvery: number;
  length: number;
}

/**
 * Etched calibration marks for several segmented rings, merged into one
 * geometry. A 5° step with a 30° major mark keeps the total well below 72 ticks.
 */
export function createEtchedTicks(arcs: TickArcSpec[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const progress: number[] = [];
  let drawn = 0;
  for (const arc of arcs) {
    const first = Math.ceil(arc.start / arc.step) * arc.step;
    for (let degrees = first; degrees <= arc.end && drawn < 72; degrees += arc.step) {
      const index = Math.round(degrees / arc.step);
      const major = index % arc.majorEvery === 0;
      const length = major ? arc.length : arc.length * 0.42;
      const angle = degrees * DEG;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      pushSegment(
        positions,
        arc.centre[0] + c * arc.radius,
        arc.centre[1] + s * arc.radius,
        arc.centre[2],
        arc.centre[0] + c * (arc.radius + length),
        arc.centre[1] + s * (arc.radius + length),
        arc.centre[2],
      );
      // FE-04 sweep coordinate: one travelling pulse along the tick path.
      progress.push(drawn / 72, drawn / 72);
      drawn += 1;
    }
  }
  const geometry = lineGeometry(positions);
  geometry.setAttribute("aProgress", new THREE.Float32BufferAttribute(progress, 1));
  return geometry;
}

/** One datum rule and one corner registration mark for a measurement plane. */
export function createDatumGeometry(width: number, height: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const w = width / 2;
  const h = height / 2;
  pushSegment(positions, -w, 0, 0, w, 0, 0);
  pushSegment(positions, w - 0.16, h, 0, w, h, 0);
  pushSegment(positions, w, h - 0.16, 0, w, h, 0);
  return lineGeometry(positions);
}

/**
 * Isolines wrapped around a probe tip inside a ~1.6 unit ellipsoid. Vertex
 * colours fade to the void colour by 80% radius, so the field has no edge wall.
 */
export function createContourVolumeGeometry(lines: number, tip: Vec3): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const voidColor = new THREE.Color(tokens.void);
  const alloy = new THREE.Color(tokens.alloy);
  const frost = new THREE.Color(tokens.frost);
  const latitudes = [-0.28, 0.34];
  const segments = 44;
  // Partial sweeps with a deliberate gap: these never read as nested full rings.
  const sweepStart = -Math.PI * 0.62;
  const sweepEnd = Math.PI * 0.72;

  for (let line = 0; line < lines; line += 1) {
    const t = lines > 1 ? line / (lines - 1) : 0;
    const shell = 0.24 + Math.pow(t, 0.9) * 0.96;
    const fade = 1 - smoothstep(0.34, 0.72, t);
    const base = line % 5 === 0 ? frost : alloy;
    const colour = voidColor.clone().lerp(base, 0.05 + 0.5 * fade);
    const r = colour.r;
    const g = colour.g;
    const b = colour.b;

    for (const latitude of latitudes) {
      let previous: Vec3 | null = null;
      for (let step = 0; step <= segments; step += 1) {
        const angle = sweepStart + ((sweepEnd - sweepStart) * step) / segments;
        const point: Vec3 = [
          tip[0] + shell * Math.cos(latitude) * Math.cos(angle),
          tip[1] + shell * 0.6 * Math.sin(latitude),
          tip[2] + shell * 0.4 * Math.cos(latitude) * Math.sin(angle),
        ];
        if (previous) {
          pushSegment(positions, previous[0], previous[1], previous[2], point[0], point[1], point[2]);
          colors.push(r, g, b, r, g, b);
        }
        previous = point;
      }
    }
  }

  return lineGeometry(positions, colors);
}

/** Deterministic sample points confined to the measurement volume. */
export function createVolumeSamples(count: number, tip: Vec3): THREE.BufferGeometry {
  const positions = new Float32Array(Math.max(0, count) * 3);
  const golden = 2.399963229728653;
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.5) / count;
    const y = 1 - 2 * t;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const angle = i * golden;
    positions[i * 3] = tip[0] + Math.cos(angle) * radius * 1.08;
    positions[i * 3 + 1] = tip[1] + y * 0.58;
    positions[i * 3 + 2] = tip[2] + Math.sin(angle) * radius * 0.46;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return geometry;
}

/** Abstract ruled text lines on a source-document sheet. Seeded, never random. */
export function createRuledLines(seed: number, rows: number, width: number, height: number): THREE.BufferGeometry {
  const positions: number[] = [];
  let state = seed >>> 0;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let row = 0; row < rows; row += 1) {
    if (next() < 0.22) continue;
    const y = -height / 2 + ((row + 0.5) * height) / rows;
    const length = width * (0.3 + next() * 0.56);
    const x = -width / 2 + next() * (width - length);
    pushSegment(positions, x, y, 0, x + length, y, 0);
  }
  return lineGeometry(positions);
}

/** Routed polyline as line segments; used for provenance and retrieval paths. */
export function createPolylineGeometry(points: Vec3[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const progress: number[] = [];
  const last = points.length - 1;
  for (let i = 1; i < points.length; i += 1) {
    const from = points[i - 1];
    const to = points[i];
    pushSegment(positions, from[0], from[1], from[2], to[0], to[1], to[2]);
    progress.push((i - 1) / last, i / last);
  }
  const geometry = lineGeometry(positions);
  geometry.setAttribute("aProgress", new THREE.Float32BufferAttribute(progress, 1));
  return geometry;
}

/** Superelliptical isotherm bands confined to a pouch-cell face. */
export function createThermalContours(spacing = 1, bands = 7): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const palette = [new THREE.Color(tokens.frost), new THREE.Color(tokens.alloy), new THREE.Color(tokens.graphite)];
  const segments = 64;
  const shape = (value: number) => Math.sign(value) * Math.pow(Math.abs(value), 0.62);

  const radial: number[] = [];
  for (let band = 0; band < bands; band += 1) {
    const a = (0.3 + band * 0.14) * spacing;
    const b = (0.1 + band * 0.035) * spacing;
    const z = 0.585 + band * 0.002;
    const colour = palette[band % palette.length];
    const strength = 0.85 - (band / bands) * 0.28;
    const bandProgress = bands > 1 ? band / (bands - 1) : 0;
    let previous: Vec3 | null = null;
    for (let step = 0; step <= segments; step += 1) {
      const angle = (step / segments) * Math.PI * 2;
      const point: Vec3 = [a * shape(Math.cos(angle)), b * shape(Math.sin(angle)), z];
      if (previous) {
        pushSegment(positions, previous[0], previous[1], previous[2], point[0], point[1], point[2]);
        colors.push(colour.r * strength, colour.g * strength, colour.b * strength);
        colors.push(colour.r * strength, colour.g * strength, colour.b * strength);
        radial.push(bandProgress, bandProgress);
      }
      previous = point;
    }
  }
  const geometry = lineGeometry(positions, colors);
  geometry.setAttribute("aRadial", new THREE.Float32BufferAttribute(radial, 1));
  return geometry;
}

/** Wireframe edges of the faceted model core. */
export function createFacetEdges(): THREE.BufferGeometry {
  const solid = new THREE.IcosahedronGeometry(1, 0);
  const edges = new THREE.EdgesGeometry(solid);
  solid.dispose();
  return edges;
}

/** Rectangular calibration frame drawn as line segments. */
export function createFrameGeometry(width: number, height: number): THREE.BufferGeometry {
  const x = width / 2;
  const y = height / 2;
  const corners: Array<[number, number]> = [
    [-x, -y],
    [x, -y],
    [x, y],
    [-x, y],
  ];
  const positions: number[] = [];
  for (let i = 0; i < 4; i += 1) {
    const a = corners[i];
    const b = corners[(i + 1) % 4];
    pushSegment(positions, a[0], a[1], 0, b[0], b[1], 0);
  }
  return lineGeometry(positions);
}
