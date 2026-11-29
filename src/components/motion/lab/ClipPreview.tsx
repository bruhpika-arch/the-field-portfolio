"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useLabDispose, useLabEngine, type LabPreviewProps } from "./shared";

const DEG = Math.PI / 180;

/** FX-08 — six Aperture blades settle over 420 ms; reduced is fully open. */
export function ClipPreview({ reduced }: LabPreviewProps) {
  const { time } = useLabEngine("clip");
  const blades = useRef<Array<THREE.Mesh | null>>([]);
  const geometry = useMemo(() => new THREE.BoxGeometry(1, 0.16, 0.04), []);
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ color: 0xa9b9bc, metalness: 0.7, roughness: 0.4 }),
    [],
  );
  useLabDispose(geometry, material);

  useFrame(() => {
    const cycle = time.current % 1.6;
    const raw = reduced ? 1 : Math.min(1, cycle / 0.42);
    const eased = 1 - Math.pow(1 - raw, 3);
    blades.current.forEach((blade, index) => {
      if (!blade) return;
      const angle = (index / 6) * Math.PI * 2 + Math.PI / 2 + (1 - eased) * 8 * DEG;
      blade.rotation.z = angle;
      blade.position.set(Math.cos(angle) * 0.75, Math.sin(angle) * 0.75, 0);
    });
  });

  return (
    <group>
      {Array.from({ length: 6 }, (_, index) => (
        <mesh
          key={index}
          ref={(node) => {
            blades.current[index] = node;
          }}
          geometry={geometry}
          material={material}
        />
      ))}
    </group>
  );
}
