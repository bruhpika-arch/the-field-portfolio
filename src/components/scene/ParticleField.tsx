"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useField } from "@/components/field-provider";
import { sceneConfig } from "@/lib/scene-config";
import { useDispose, type SceneResources } from "./resources";

/** A sparse lattice of measurement points — restrained by the media budget. */
export function ParticleField({ resources }: { resources: SceneResources }) {
  const { state } = useField();
  const pointsRef = useRef<THREE.Points>(null);
  const count = sceneConfig.particles[state.media];

  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    // Deterministic low-discrepancy placement; no per-frame allocation.
    for (let i = 0; i < count; i += 1) {
      const t = (i + 0.5) / count;
      const angle = i * 2.399963229728653;
      const radius = 1.6 + Math.sqrt(t) * 5.6;
      positions[i * 3] = Math.cos(angle) * radius * 1.18;
      positions[i * 3 + 1] = Math.sin(angle) * radius * 0.72;
      positions[i * 3 + 2] = -1.4 - ((i * 7) % 11) * 0.24;
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return result;
  }, [count]);

  useDispose(geometry);

  useFrame(({ clock }) => {
    if (state.motion === "reduced" || !pointsRef.current) return;
    pointsRef.current.rotation.z = clock.elapsedTime * 0.004;
    pointsRef.current.position.y = Math.sin(clock.elapsedTime * 0.08) * 0.055;
  });

  return <points ref={pointsRef} geometry={geometry} material={resources.materials.particles} />;
}
