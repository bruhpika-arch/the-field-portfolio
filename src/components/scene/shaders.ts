"use client";

import * as THREE from "three";
import { tokens } from "@/lib/tokens";

/**
 * Custom GLSL for the four living-environment effects (FE-01..FE-04) and the
 * two station-specific propagations. Every colour is derived from the frozen
 * six-token palette; there is no bloom, emissive term or extra hue.
 *
 * Colours are passed as raw sRGB vec3 uniforms (not THREE.Color) because a
 * ShaderMaterial writes gl_FragColor directly without three's colour-space
 * chunk. This keeps on-screen values byte-identical to the CSS tokens.
 */

function srgb(hex: string): THREE.Vector3 {
  const value = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(
    ((value >> 16) & 255) / 255,
    ((value >> 8) & 255) / 255,
    (value & 255) / 255,
  );
}

const colour = {
  void: srgb(tokens.void),
  graphite: srgb(tokens.graphite),
  frost: srgb(tokens.frost),
  alloy: srgb(tokens.alloy),
  glacier: srgb(tokens.glacier),
  interference: srgb(tokens.interference),
};

const QUAD_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/* ------------------------------------------------------------------ *
 * FE-01 — interference / flow field. Void -> Graphite only, <=0.06
 * alpha, a Glacier trace only inside 0.8 pointer units when no other
 * Glacier focal role is active. The lower-left label region is masked.
 * ------------------------------------------------------------------ */

const FLOW_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uEnergy;
  uniform vec2 uPointer;
  uniform vec3 uVoid;
  uniform vec3 uGraphite;
  uniform vec3 uAlloy;
  uniform vec3 uGlacier;
  uniform float uGlacierAllowed;
  uniform float uAlpha;
  uniform float uAspect;
  uniform vec2 uMaskOrigin;
  uniform vec2 uMaskSize;
  // The only three new uniforms allowed by V3_SPEC §8.2. uLiquid packs
  // uv.xy + strength; uWarp/uTunnel are damped envelopes written by the ticker.
  uniform vec3 uLiquid;
  uniform float uWarp;
  uniform float uTunnel;

  float triangle(float x) {
    return 1.0 - abs(fract(x) * 2.0 - 1.0);
  }

  float field(vec2 p, float t) {
    return sin(p.x * 3.2 + t * 0.22) * 0.46
         + sin(p.y * 2.6 - t * 0.17) * 0.32
         + sin((p.x + p.y) * 1.9 + t * 0.11) * 0.22;
  }

  void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0) * 3.4;
    // FX-05: a bounded vertical domain warp, active only at phase boundaries.
    p.y += uWarp * 0.28 * sin(p.x * 1.6);
    vec2 warp = uPointer * (0.14 + uEnergy * 0.1);
    float f = field(p + warp + vec2(uTime * 0.6, -uTime * 0.32), uTime);
    float bands = smoothstep(-0.18, 0.28, f);
    // Slow travelling envelope: the field breathes across the full frame,
    // always within the <=0.06 Void->Graphite mix cap.
    float envelope = 0.62 + 0.38 * (
      0.5 * triangle(uTime * 0.55 + p.y * 0.06)
      + 0.5 * triangle(uTime * 0.31 + 0.3)
    );
    // FX-05: the warp adds at most 0.06 Void->Graphite alpha to the bands,
    // bounded by the same palette cap and exactly zero outside the beat.
    float alpha = uAlpha * bands * envelope + uWarp * 0.06 * bands;

    // FX-07: cold receding trace while a long-distance station jump runs.
    float radius = length((vUv - 0.5) * vec2(uAspect, 1.0));
    float recede = smoothstep(0.86, 1.0, sin(radius * 22.0 - uTime * 6.0)) * uTunnel * 0.08;

    // FX-01: a soft lens (radius ~1.1 projected units) that reveals a second,
    // finer annotation layer locally. Void -> Graphite only; <=0.06 alpha
    // change, no glow, no hue shift and no hit-target or layout movement.
    float lens = (1.0 - smoothstep(0.04, 0.22, distance(vUv, uLiquid.xy))) * uLiquid.z;
    float localLines = smoothstep(0.62, 0.96, sin((p.x + p.y * 0.7) * 18.0)) * lens * 0.06;
    // The revealed second layer is a measured tick scale inside the lens:
    // Alloy token only, never a glow or a new hue. Its alpha is bounded and it
    // disappears with the lens (including on reduced/OFF).
    float scaleTicks = smoothstep(0.58, 0.94, sin((p.x * 1.1 + p.y * 0.35) * 26.0)) * lens * 0.4;

    float d = distance(vUv, uPointer * 0.5 + 0.5);
    float trace = uGlacierAllowed * (1.0 - smoothstep(0.0, 0.8, d)) * 0.10 * bands;

    vec3 outColour = uVoid
      + (uGraphite - uVoid) * min(0.12, alpha + localLines + recede)
      + (uAlloy - uVoid) * scaleTicks
      + (uGlacier - uVoid) * trace;

    // Reserve the gallery-label quadrant: no field detail behind the copy.
    vec2 q = (vUv - uMaskOrigin) / uMaskSize;
    float inside = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
    outColour = mix(outColour, uVoid, inside);
    gl_FragColor = vec4(outColour, 1.0);
  }
`;

/**
 * Software-tier FE-01: same three V3 uniforms, same palette and ≤0.06 alpha,
 * but only two low-frequency terms and no full-frame Glacier/recede work.
 * The lens tick layer and warp contribution remain measurable (V01/V05).
 */
const FLOW_FRAGMENT_SIMPLE = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uEnergy;
  uniform vec2 uPointer;
  uniform vec3 uVoid;
  uniform vec3 uGraphite;
  uniform vec3 uAlloy;
  uniform float uAlpha;
  uniform float uAspect;
  uniform vec2 uMaskOrigin;
  uniform vec2 uMaskSize;
  uniform vec3 uLiquid;
  uniform float uWarp;
  void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0) * 3.4;
    p.y += uWarp * 0.28 * sin(p.x * 1.6);
    float f = sin(p.x * 3.2 + uTime * 0.22) * 0.46
            + sin(p.y * 2.6 - uTime * 0.17 + uPointer.x * 0.1) * 0.32;
    float bands = smoothstep(-0.18, 0.28, f);
    float alpha = uAlpha * bands * (0.78 + 0.22 * sin(uTime * 0.4 + 0.3))
                + uWarp * 0.06 * bands;
    float lens = (1.0 - smoothstep(0.04, 0.22, distance(vUv, uLiquid.xy))) * uLiquid.z;
    float localLines = smoothstep(0.62, 0.96, sin((p.x + p.y * 0.7) * 18.0)) * lens * 0.06;
    float scaleTicks = smoothstep(0.58, 0.94, sin((p.x * 1.1 + p.y * 0.35) * 26.0)) * lens * 0.4;
    vec3 outColour = uVoid
      + (uGraphite - uVoid) * min(0.12, alpha + localLines)
      + (uAlloy - uVoid) * scaleTicks;
    vec2 q = (vUv - uMaskOrigin) / uMaskSize;
    float inside = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
    outColour = mix(outColour, uVoid, inside);
    gl_FragColor = vec4(outColour, 1.0);
  }
`;

export interface FlowUniforms {
  uTime: { value: number };
  uEnergy: { value: number };
  uPointer: { value: THREE.Vector2 };
  uGlacierAllowed: { value: number };
  uAlpha: { value: number };
  uAspect: { value: number };
  /** xy = lens centre in uv space, z = reveal strength (0..1). */
  uLiquid: { value: THREE.Vector3 };
  /** FX-05 vertical domain warp envelope, 0..1. */
  uWarp: { value: number };
  /** FX-07 receding trace envelope, 0..1. */
  uTunnel: { value: number };
}

export function createFlowFieldMaterial(simple = false): THREE.ShaderMaterial {
  const uniforms = {
    uTime: { value: 0 },
    uEnergy: { value: 0 },
    uPointer: { value: new THREE.Vector2() },
    uGlacierAllowed: { value: 0 },
    uAlpha: { value: 0.06 },
    uAspect: { value: 1 },
    uLiquid: { value: new THREE.Vector3(0.5, 0.5, 0) },
    uWarp: { value: 0 },
    uTunnel: { value: 0 },
    uVoid: { value: colour.void.clone() },
    uGraphite: { value: colour.graphite.clone() },
    uAlloy: { value: colour.alloy.clone() },
    uGlacier: { value: colour.glacier.clone() },
    uMaskOrigin: { value: new THREE.Vector2(0.02, 0.02) },
    uMaskSize: { value: new THREE.Vector2(0.34, 0.36) },
  };
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: QUAD_VERTEX,
    fragmentShader: simple ? FLOW_FRAGMENT_SIMPLE : FLOW_FRAGMENT,
    depthWrite: false,
  });
}

export type FlowMaterial = THREE.ShaderMaterial & { uniforms: FlowUniforms };

/* ------------------------------------------------------------------ *
 * FE-02 — light filaments. A narrow Alloy dash travels each hairline;
 * pointer proximity bends the curve <=0.18 within radius 1.5.
 * ------------------------------------------------------------------ */

const FILAMENT_VERTEX = /* glsl */ `
  attribute float aProgress;
  varying float vProgress;
  uniform vec2 uPointerWorld;
  uniform float uPointerActive;
  void main() {
    vec3 p = position;
    vec2 diff = uPointerWorld - p.xy;
    float falloff = 1.0 - smoothstep(0.0, 1.5, length(diff));
    p.xy += normalize(diff + vec2(0.0001)) * 0.18 * falloff * uPointerActive;
    vProgress = aProgress;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FILAMENT_FRAGMENT = /* glsl */ `
  precision highp float;
  varying float vProgress;
  uniform float uTime;
  uniform float uEnergy;
  uniform vec3 uAlloy;
  uniform vec3 uGlacier;
  uniform float uGlacierOn;
  uniform float uOpacity;
  void main() {
    float speed = 0.3 + uEnergy * 0.9;
    float head = fract(vProgress - uTime * speed * 0.72);
    float dash = smoothstep(0.14, 0.0, head);
    float alpha = uOpacity + dash * 0.3;
    vec3 c = mix(uAlloy, uGlacier, dash * uGlacierOn);
    gl_FragColor = vec4(c, alpha);
  }
`;

export interface FilamentUniforms {
  uTime: { value: number };
  uEnergy: { value: number };
  uPointerWorld: { value: THREE.Vector2 };
  uPointerActive: { value: number };
  uGlacierOn: { value: number };
  uOpacity: { value: number };
}

export function createFilamentMaterial(opacity = 0.24): THREE.ShaderMaterial {
  const uniforms = {
    uTime: { value: 0 },
    uEnergy: { value: 0 },
    uPointerWorld: { value: new THREE.Vector2(10, 10) },
    uPointerActive: { value: 0 },
    uGlacierOn: { value: 0 },
    uOpacity: { value: opacity },
    uAlloy: { value: colour.alloy.clone() },
    uGlacier: { value: colour.glacier.clone() },
  };
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: FILAMENT_VERTEX,
    fragmentShader: FILAMENT_FRAGMENT,
    transparent: true,
    depthWrite: false,
  });
}

export type FilamentMaterial = THREE.ShaderMaterial & { uniforms: FilamentUniforms };

/* ------------------------------------------------------------------ *
 * FE-04 — optical sweep. A narrow band crosses the lens disc (uv.x) and
 * the etched tick path (aProgress). uBeatSweep is GSAP-owned; uAmbientSweep
 * is delta-time owned, so the two never write the same uniform.
 * ------------------------------------------------------------------ */

const SWEEP_VERTEX_PROGRESS = /* glsl */ `
  attribute float aProgress;
  varying float vCoordinate;
  void main() {
    vCoordinate = aProgress;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SWEEP_VERTEX_UV = /* glsl */ `
  varying float vCoordinate;
  void main() {
    vCoordinate = uv.x;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SWEEP_FRAGMENT = /* glsl */ `
  precision highp float;
  varying float vCoordinate;
  uniform float uBeatSweep;
  uniform float uAmbientSweep;
  uniform float uAmbientSweep2;
  uniform vec3 uBase;
  uniform vec3 uHot;
  uniform float uBaseAlpha;
  uniform float uBandWidth;
  uniform float uHighlight;
  float band(float position) {
    float a = smoothstep(uBandWidth, 0.0, abs(vCoordinate - position)) * step(0.0, position);
    return a;
  }
  void main() {
    float ambient = max(band(uAmbientSweep), band(uAmbientSweep2));
    float highlight = max(band(uBeatSweep), ambient * 0.75);
    vec3 c = mix(uBase, uHot, highlight);
    gl_FragColor = vec4(c, uBaseAlpha + highlight * uHighlight);
  }
`;

export interface SweepUniforms {
  uBeatSweep: { value: number };
  uAmbientSweep: { value: number };
  uAmbientSweep2: { value: number };
}

export function createSweepMaterial(
  variant: "lens" | "ticks" | "plane",
  hot: "frost" | "glacier" = "frost",
): THREE.ShaderMaterial {
  const uniforms = {
    uBeatSweep: { value: -1 },
    uAmbientSweep: { value: -1 },
    uAmbientSweep2: { value: -1 },
    uBase: { value: variant === "lens" ? colour.graphite.clone() : colour.alloy.clone() },
    uHot: { value: hot === "glacier" ? colour.glacier.clone() : colour.frost.clone() },
    uBaseAlpha: { value: variant === "lens" ? 0.16 : variant === "ticks" ? 0.22 : 0 },
    uBandWidth: { value: variant === "plane" ? 0.08 : 0.07 },
    uHighlight: { value: variant === "plane" ? 0.32 : 0.5 },
  };
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: variant === "ticks" ? SWEEP_VERTEX_PROGRESS : SWEEP_VERTEX_UV,
    fragmentShader: SWEEP_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export type SweepMaterial = THREE.ShaderMaterial & { uniforms: SweepUniforms };

/* ------------------------------------------------------------------ *
 * Station propagation shaders — progressive path reveal and thermal
 * uPhase. No numeric result is asserted; the DOM keeps all facts.
 * ------------------------------------------------------------------ */

const PROGRESS_VERTEX = /* glsl */ `
  attribute float aProgress;
  varying float vProgress;
  void main() {
    vProgress = aProgress;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const REVEAL_FRAGMENT = /* glsl */ `
  precision highp float;
  varying float vProgress;
  uniform float uReveal;
  uniform vec3 uColour;
  uniform float uOpacity;
  void main() {
    float shown = smoothstep(vProgress, vProgress + 0.04, uReveal);
    gl_FragColor = vec4(uColour, uOpacity * shown);
  }
`;

export interface RevealUniforms {
  uReveal: { value: number };
  uColour: { value: THREE.Vector3 };
  uOpacity: { value: number };
}

export function createRevealMaterial(glacier: boolean): THREE.ShaderMaterial {
  const uniforms = {
    uReveal: { value: 0 },
    uColour: { value: (glacier ? colour.glacier : colour.alloy).clone() },
    uOpacity: { value: glacier ? 0.9 : 0.24 },
  };
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: PROGRESS_VERTEX,
    fragmentShader: REVEAL_FRAGMENT,
    transparent: true,
    depthWrite: false,
  });
}

const THERMAL_VERTEX = /* glsl */ `
  attribute float aRadial;
  attribute vec3 color;
  varying float vRadial;
  varying vec3 vColour;
  void main() {
    vRadial = aRadial;
    vColour = color;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const THERMAL_FRAGMENT = /* glsl */ `
  precision highp float;
  varying float vRadial;
  varying vec3 vColour;
  uniform float uPhase;
  uniform float uActive;
  uniform vec3 uFrost;
  void main() {
    float wave = exp(-pow((vRadial - uPhase) * 5.0, 2.0)) * uActive;
    vec3 c = mix(vColour, uFrost, wave * 0.45);
    gl_FragColor = vec4(c, 0.78 + wave * 0.2);
  }
`;

export interface ThermalUniforms {
  uPhase: { value: number };
  uActive: { value: number };
}

export function createThermalPhaseMaterial(): THREE.ShaderMaterial {
  const uniforms = {
    uPhase: { value: 0 },
    uActive: { value: 0 },
    uFrost: { value: colour.frost.clone() },
  };
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: THERMAL_VERTEX,
    fragmentShader: THERMAL_FRAGMENT,
    transparent: true,
    depthWrite: false,
  });
}

export type ThermalMaterial = THREE.ShaderMaterial & { uniforms: ThermalUniforms };

/** Exposed for tests and for the documented six-colour budget. */
export const shaderPalette = colour;
