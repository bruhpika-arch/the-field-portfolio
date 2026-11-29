"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useLabDispose, useLabEngine, type LabPreviewProps } from "./shared";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** FX-06 — 180° about the long axis (900 ms) then plate separation (500 ms). */
export function FlipPreview({ reduced }: LabPreviewProps) {
  const { time } = useLabEngine("flip");
  const root = useRef<THREE.Group>(null);
  const plates = useRef<Array<THREE.Mesh | null>>([]);
  const geometry = useMemo(() => new THREE.BoxGeometry(2.4, 0.07, 1.2), []);
  const materials = useMemo(
    () =>
      [0x182125, 0x91beb4, 0xa9b9bc, 0xe6eceb, 0xa9b9bc, 0x91beb4, 0x182125, 0xe6eceb].map(
        (color) => new THREE.MeshStandardMaterial({ color, metalness: 0.4, roughness: 0.7 }),
      ),
    [],
  );
  useLabDispose(geometry, ...materials);

  useFrame(() => {
    const t = reduced ? 1.4 : time.current % 2.8;
    const rotation = reduced ? 1 : clamp(t / 0.9);
    const separation = reduced ? 1 : clamp((t - 0.9) / 0.5);
    if (root.current) root.current.rotation.x = rotation * Math.PI;
    plates.current.forEach((plate, index) => {
      if (plate) plate.position.y = -0.32 + index * 0.09 + (index - 3.5) * 0.06 * separation;
    });
  });

  return (
    <group ref={root}>
      {materials.map((material, index) => (
        <mesh
          key={index}
          ref={(node) => {
            plates.current[index] = node;
          }}
          geometry={geometry}
          material={material}
          position={[0, -0.32 + index * 0.09, 0]}
        />
      ))}
    </group>
  );
}
