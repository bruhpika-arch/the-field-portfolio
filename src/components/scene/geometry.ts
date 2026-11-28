"use client";

import * as THREE from "three";

/** Pure buffer-geometry builders. Callers own and dispose the returned geometry. */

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

/** Fine radial calibration ticks, major ticks every ninth mark. */
export function createCalibrationGeometry(ticks = 216): THREE.BufferGeometry {
  const positions: number[] = [];
  for (let i = 0; i < ticks; i += 1) {
    const angle = (i / ticks) * Math.PI * 2;
    const major = i % 9 === 0;
    const inner = major ? 0.932 : 0.952;
    const outer = major ? 1.055 : 0.995;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    pushSegment(positions, inner * c, inner * s, 0, outer * c, outer * s, 0);
  }
  // A secondary inner scale, deliberately sparser.
  for (let i = 0; i < 72; i += 1) {
    const angle = (i / 72) * Math.PI * 2 + 0.03;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    pushSegment(positions, 0.7 * c, 0.7 * s, 0, (i % 6 === 0 ? 0.755 : 0.735) * c, (i % 6 === 0 ? 0.755 : 0.735) * s, 0);
  }
  // Two orthogonal datum axes with a gap at the centre.
  pushSegment(positions, -1.18, 0, 0, -0.3, 0, 0);
  pushSegment(positions, 0.3, 0, 0, 1.18, 0, 0);
  pushSegment(positions, 0, -1.18, 0, 0, -0.3, 0);
  pushSegment(positions, 0, 0.3, 0, 0, 1.18, 0);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

/**
 * Topographic isolines on a rear plane. Each loop is a closed polyline with a
 * restrained harmonic modulation so it reads as a measured surface, not noise.
 */
export function createContourGeometry(count: number, depth: number, phase: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const segments = 112;

  for (let line = 0; line < count; line += 1) {
    const base = 0.85 + line * 0.29;
    const z = depth - (line % 3) * 0.06;
    let previousX = 0;
    let previousY = 0;

    for (let step = 0; step <= segments; step += 1) {
      const angle = (step / segments) * Math.PI * 2;
      const modulation =
        1 +
        0.055 * Math.sin(angle * 3 + phase + line * 0.24) +
        0.028 * Math.cos(angle * 5 - phase * 0.7 - line * 0.13);
      const x = Math.cos(angle) * base * modulation * 1.5;
      const y = Math.sin(angle) * base * modulation * 0.92;
      if (step > 0) pushSegment(positions, previousX, previousY, z, x, y, z);
      previousX = x;
      previousY = y;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

/** Deterministic point set used by the provenance-network apparatus. */
export function provenanceNodes(): Array<[number, number, number]> {
  const nodes: Array<[number, number, number]> = [];
  const total = 11;
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < total; i += 1) {
    const y = 1 - (i / (total - 1)) * 2;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const angle = golden * i;
    nodes.push([Math.cos(angle) * radius * 0.62, y * 0.62, Math.sin(angle) * radius * 0.34]);
  }
  return nodes;
}

export function createProvenanceGeometry(nodes: Array<[number, number, number]>): THREE.BufferGeometry {
  const positions: number[] = [];
  for (let i = 1; i < nodes.length; i += 1) {
    const from = nodes[i];
    const to = nodes[i % 2 === 0 ? Math.max(0, i - 2) : i - 1];
    pushSegment(positions, from[0], from[1], from[2], to[0], to[1], to[2]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

/** Nested isotherms for the thermal-field apparatus. */
export function createIsothermGeometry(loops = 7): THREE.BufferGeometry {
  const positions: number[] = [];
  const segments = 72;
  for (let loop = 0; loop < loops; loop += 1) {
    const radius = 0.18 + loop * 0.098;
    const z = loop * 0.012;
    let px = 0;
    let py = 0;
    for (let step = 0; step <= segments; step += 1) {
      const angle = (step / segments) * Math.PI * 2;
      const modulation = 1 + 0.09 * Math.sin(angle * 2 + loop * 0.5);
      const x = Math.cos(angle) * radius * modulation * 1.35;
      const y = Math.sin(angle) * radius * modulation;
      if (step > 0) pushSegment(positions, px, py, z, x, y, z);
      px = x;
      py = y;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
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
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}
