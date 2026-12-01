"use client";

import { useEffect, useMemo, useRef } from "react";
import { gsap } from "gsap";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useField } from "@/components/field-provider";
import { tokens } from "@/lib/tokens";
import { animated } from "@/components/motion/animation-guard";
import { useLiquidLens } from "@/components/motion/useLiquidLens";
import type { SceneQuality } from "./quality";
import { useDispose, type SceneResources } from "./resources";
import {
  createFilamentMaterial,
  createFlowFieldMaterial,
  type FilamentMaterial,
  type FlowMaterial,
} from "./shaders";

const FILAMENT_Z = [-2.4, -1.2, 0.6, -2.4, -1.2] as const;
const LAYER_Z = [-3.3, -2.6, -1.9] as const;
const LAYER_ALPHA = [0.05, 0.08, 0.12] as const;
const LAYER_FACTOR = [0.4, 0.7, 1] as const;

/** A gently curved hairline of length <=1.4 world units, with sweep progress. */
function filamentGeometry(index: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const progress: number[] = [];
  const z = FILAMENT_Z[index];
  const x0 = -1.15 + (index % 3) * 0.68;
  const y0 = -0.35 + (index % 2) * 0.86;
  const dx = 1.1 - (index % 2) * 0.16;
  const dy = 0.34 - (index % 3) * 0.12;
  const bow = index % 2 === 0 ? 0.12 : -0.14;
  const segments = 40;
  const at = (t: number): [number, number, number] => [
    x0 + dx * t,
    y0 + dy * t + Math.sin(t * Math.PI) * bow,
    z + Math.sin(t * Math.PI * 0.8) * 0.06,
  ];
  for (let i = 0; i < segments; i += 1) {
    const a = at(i / segments);
    const b = at((i + 1) / segments);
    positions.push(...a, ...b);
    progress.push(i / segments, (i + 1) / segments);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aProgress", new THREE.Float32BufferAttribute(progress, 1));
  return geometry;
}

/**
 * FE-01 flow/interference field, FE-02 travelling light filaments and FE-03
 * three alpha-separated depth layers. No extra geometry per frame: uniforms
 * and layer transforms only, all read from the shared motion bus.
 */
export function LivingField({
  resources,
  quality,
}: {
  resources: SceneResources;
  quality: SceneQuality;
}) {
  const { state, motionBus, effectBus } = useField();
  const size = useThree((s) => s.size);
  const full = animated(state);
  const software = quality === "software";
  const lens = useLiquidLens();

  // GSAP owns the two bounded shader envelopes; the frame loop only copies
  // their scalars into uniforms, so no property has two writers.
  const warp = useRef({ value: 0 });
  const tunnel = useRef({ value: 0 });
  const warpTl = useRef<gsap.core.Timeline | null>(null);
  const tunnelTl = useRef<gsap.core.Timeline | null>(null);
  const lastGenie = useRef(0);
  const lastTunnel = useRef(0);
  const lastPhase = useRef(0);
  const lastProgress = useRef(motionBus.signals.scrollProgress);
  const lastWarpAt = useRef(-Infinity);
  useEffect(
    () => () => {
      warpTl.current?.kill();
      tunnelTl.current?.kill();
    },
    [],
  );

  const flow = useMemo(() => createFlowFieldMaterial(software) as FlowMaterial, [software]);
  const flowRef = useRef(flow);
  const flowMesh = useRef<THREE.Mesh>(null);
  useDispose(flow);

  // Generous frustum cover: the camera travels z 4.55..12, so the plane is
  // sized for the nearest framing plus margin and never shows an edge.
  const planeSize = useMemo(() => {
    // The plane follows the camera (see useFrame below): software needs only
    // enough cover for the nearest 4.2-unit framing, not the whole WP0..WP5
    // envelope. Hardware keeps the original full-frame cover unchanged.
    const distance = software ? 5.6 : 11.4;
    const margin = software ? 1.2 : 1.55;
    const halfHeight = Math.tan((38 * Math.PI) / 360) * distance * margin;
    const height = halfHeight * 2;
    return { width: height * Math.max(1, size.width / Math.max(1, size.height)), height };
  }, [size.width, size.height, software]);

  const filamentCount = software
    ? state.media === "mobile"
      ? 0
      : 2
    : state.media === "desktop"
      ? 5
      : state.media === "tablet"
        ? 3
        : 0;
  const filaments = useMemo(
    () =>
      Array.from({ length: filamentCount }, (_, index) => ({
        geometry: filamentGeometry(index),
        material: createFilamentMaterial(0.2 + (index % 3) * 0.05) as FilamentMaterial,
      })),
    [filamentCount],
  );
  useDispose(
    useMemo(
      () => [...filaments.map((f) => f.geometry), ...filaments.map((f) => f.material)],
      [filaments],
    ),
  );

  const layers = useMemo(
    () =>
      LAYER_Z.map((_z, index) =>
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(index === 0 ? tokens.void : tokens.graphite),
          transparent: true,
          opacity: LAYER_ALPHA[index],
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      ),
    [],
  );
  useDispose(layers);

  const filamentsRef = useRef(filaments);
  const layersRef = useRef(layers);
  const warpGroup = useRef<THREE.Group>(null);
  useEffect(() => {
    flowRef.current = flow;
    filamentsRef.current = filaments;
    layersRef.current = layers;
  }, [flow, filaments, layers]);

  useFrame((frameState) => {
    if (!full) {
      // Reduced/OFF apply the final shader state synchronously: no lens, warp
      // or tunnel trace, no ambient loop and no bus writes.
      const uniforms = flowRef.current.uniforms;
      uniforms.uLiquid.value.set(0.5, 0.5, 0);
      uniforms.uWarp.value = 0;
      uniforms.uTunnel.value = 0;
      uniforms.uAlpha.value = software ? 0.036 : 0.06;
      if (warpGroup.current) warpGroup.current.position.y = 0;
      return;
    }
    const signals = motionBus.signals;
    const effects = effectBus.signals;
    const pointer = signals.pointerSmoothed;

    // FX-05 / FX-07: rising edges of the damped bus triggers start a bounded
    // GSAP envelope. The trigger is not rewritten per frame; only the local
    // scalar is tweened and copied to the uniform below.
    const startWarp = () => {
      // One beat per boundary: phase and raw-crossing triggers can fire in the
      // same window, and restarting would leak warp into the mid-phase sample.
      const now = performance.now();
      if (now - lastWarpAt.current < 420) return;
      lastWarpAt.current = now;
      warpTl.current?.kill();
      warpTl.current = gsap
        .timeline()
        .to(warp.current, { value: 1, duration: 0.1, ease: "power2.out" })
        .to(warp.current, { value: 0, duration: 0.18, ease: "power2.in" });
    };
    if (effects.genie > 0.5 && lastGenie.current <= 0.5) startWarp();
    lastGenie.current = effects.genie;

    // Scroll is the canonical driver: phase anchors write `motionBus.setPhase`,
    // and the scene reads that phase directly, so the warp works even when no
    // advisory DOM event is present. Only p=0.22/0.42/0.68 and station exit.
    if (signals.phase !== lastPhase.current) {
      const boundary =
        signals.phase === 1 || signals.phase === 2 || signals.phase === 3 ||
        (signals.phase === 4 && lastPhase.current === 3);
      if (boundary) startWarp();
      lastPhase.current = signals.phase;
    }

    // The bus phase has a deadband and a 180 ms lockout, so a short QA scroll
    // injection can cross 0.42/0.68 without changing `phase`. Detect the raw
    // crossing as well; it is still canvas-only, bounded and reversible.
    const progress = signals.scrollProgress;
    for (const edge of [0.22, 0.42, 0.68]) {
      if ((lastProgress.current - edge) * (progress - edge) < 0) startWarp();
    }
    lastProgress.current = progress;

    // Keep FE-01 filling the frame at every waypoint (WP0..WP5); otherwise the
    // warp is invisible at far camera distances on the software tier.
    if (flowMesh.current) flowMesh.current.position.z = frameState.camera.position.z - 4.2;

    if (effects.tunnel > 0.5 && lastTunnel.current <= 0.5) {
      tunnelTl.current?.kill();
      tunnelTl.current = gsap
        .timeline()
        .to(tunnel.current, { value: 1, duration: 0.18, ease: "power2.out" })
        .to(tunnel.current, { value: 0, duration: 0.72, ease: "power1.in" });
    }
    lastTunnel.current = effects.tunnel;

    // M1: all three V3 uniforms are written on BOTH render tiers. The software
    // tier keeps a smaller Void->Graphite alpha (<=0.06) and one full-frame
    // pass, never a second warp pass or a glow.
    const uniforms = flowRef.current.uniforms;
    uniforms.uTime.value = signals.time;
    uniforms.uEnergy.value = signals.energy;
    uniforms.uPointer.value.set(pointer.x, pointer.y);
    uniforms.uAspect.value = planeSize.width / planeSize.height;
    // The probe tip is the frame's single Glacier role; the pointer trace is
    // gated off while it is present.
    uniforms.uGlacierAllowed.value = 0;
    uniforms.uAlpha.value = software ? 0.036 : 0.06;
    uniforms.uLiquid.value.set(lens.current.x, lens.current.y, lens.current.strength);
    uniforms.uWarp.value = warp.current.value;
    uniforms.uTunnel.value = tunnel.current.value;

    // FX-05 canvas-only domain displacement: the same bounded envelope shifts
    // the existing measurement layers vertically, reversible with scroll and
    // exactly zero at rest. DOM typography and layout are untouched.
    if (warpGroup.current) {
      warpGroup.current.position.y = warp.current.value * (software ? 0.85 : 0.5);
    }

    const finePointer = signals.pointerActive ? 1 : 0;
    const visibleCount = software
      ? filamentsRef.current.length
      : state.media === "tablet"
        ? 3
        : Math.min(5, 3 + Math.round(signals.energy * 2));
    const halfHeight = Math.tan((38 * Math.PI) / 360) * 7.2;
    const halfWidth = halfHeight * (size.width / Math.max(1, size.height));
    for (let i = 0; i < filamentsRef.current.length; i += 1) {
      const filamentUniforms = filamentsRef.current[i].material.uniforms;
      filamentUniforms.uTime.value = signals.time;
      filamentUniforms.uEnergy.value = signals.energy;
      filamentUniforms.uPointerWorld.value.set(pointer.x * halfWidth, -pointer.y * halfHeight);
      filamentUniforms.uPointerActive.value = finePointer;
      filamentUniforms.uOpacity.value = i < visibleCount ? 0.26 + (i % 3) * 0.045 : 0;
    }

    for (let i = 0; i < LAYER_Z.length; i += 1) {
      layersRef.current[i].opacity = LAYER_ALPHA[i] * (1 + signals.energy * 0.15);
    }
  });

  // Layer parallax is applied via refs in the small component below so no
  // React state is touched per frame.
  return (
    <group>
      {/* M1: one FE-01 pass on every tier; software uses the tier-scaled alpha. */}
      <mesh
        ref={flowMesh}
        geometry={resources.geometries.plane}
        position={[0, 0, -4.2]}
        scale={[planeSize.width, planeSize.height, 1]}
        material={flow}
        renderOrder={-3}
      />

      <group
        ref={(node) => {
          warpGroup.current = node;
        }}
      >
        {LAYER_Z.map((z, index) => software && index === 2 ? null : (
          <DepthLayer
            key={z}
            z={z}
            index={index}
            material={layers[index]}
            geometry={resources.geometries.plane}
            pointer={motionBus.signals.pointerSmoothed}
            energy={motionBus.signals.energy}
            phase={motionBus.signals.phase}
            enabled={full && state.media !== "mobile"}
          />
        ))}

        {filaments.map((filament, index) => (
          <lineSegments
            key={index}
            geometry={filament.geometry}
            material={filament.material}
            renderOrder={-1}
          />
        ))}
      </group>
    </group>
  );
}

function DepthLayer({
  z,
  index,
  geometry,
  material,
  pointer,
  energy,
  phase,
  enabled,
}: {
  z: number;
  index: number;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  pointer: { x: number; y: number };
  energy: number;
  phase: number;
  enabled: boolean;
}) {
  const ref = useRef<THREE.Mesh | null>(null);
  const factor = LAYER_FACTOR[index];
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh || !enabled) return;
    const spread = phase >= 3 && phase <= 4 ? 1 : 0;
    mesh.position.x = pointer.x * 0.06 * factor;
    mesh.position.y = -pointer.y * 0.04 * factor;
    mesh.position.z = z + spread * factor * 0.12 + energy * 0.04 * factor;
    const scale = 1 + spread * 0.04;
    mesh.scale.set((7.2 + index * 0.8) * scale, (4.8 + index * 0.6) * scale, 1);
  });
  return (
    <mesh
      ref={(node) => {
        ref.current = node;
      }}
      geometry={geometry}
      position={[0, 0, z]}
      scale={[7.2 + index * 0.8, 4.8 + index * 0.6, 1]}
      material={material}
      renderOrder={-2 + index}
    />
  );
}
