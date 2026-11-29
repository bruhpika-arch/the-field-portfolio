"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useField } from "@/components/field-provider";
import { tokens } from "@/lib/tokens";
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
  const { state, motionBus } = useField();
  const size = useThree((s) => s.size);
  const full = state.motion === "full";
  const software = quality === "software";

  const flow = useMemo(() => createFlowFieldMaterial() as FlowMaterial, []);
  const flowRef = useRef(flow);
  useDispose(flow);

  // Generous frustum cover: the camera travels z 4.55..12, so the plane is
  // sized for the nearest framing plus margin and never shows an edge.
  const planeSize = useMemo(() => {
    const halfHeight = Math.tan((38 * Math.PI) / 360) * (7.2 + 4.2) * 1.55;
    const height = halfHeight * 2;
    return { width: height * Math.max(1, size.width / Math.max(1, size.height)), height };
  }, [size.width, size.height]);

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
  useEffect(() => {
    flowRef.current = flow;
    filamentsRef.current = filaments;
    layersRef.current = layers;
  }, [flow, filaments, layers]);

  useFrame(() => {
    if (!full) return;
    const signals = motionBus.signals;
    const pointer = signals.pointerSmoothed;
    if (!software) {
      const uniforms = flowRef.current.uniforms;
      uniforms.uTime.value = signals.time;
      uniforms.uEnergy.value = signals.energy;
      uniforms.uPointer.value.set(pointer.x, pointer.y);
      uniforms.uAspect.value = planeSize.width / planeSize.height;
      // The probe tip is the frame's single Glacier role; the pointer trace is
      // gated off while it is present.
      uniforms.uGlacierAllowed.value = 0;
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
      {!software && (
        <mesh
          geometry={resources.geometries.plane}
          position={[0, 0, -4.2]}
          scale={[planeSize.width, planeSize.height, 1]}
          material={flow}
          renderOrder={-3}
        />
      )}

      {LAYER_Z.map((z, index) => (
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
