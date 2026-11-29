"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useLabDispose, useLabEngine, type LabPreviewProps } from "./shared";

const STEP = (Math.PI * 2) / 3;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** FX-09 — three facets snap front-facing; front alpha 1, sides <=0.4. */
export function CarouselPreview({ reduced }: LabPreviewProps) {
  const { time } = useLabEngine("carousel");
  const group = useRef<THREE.Group>(null);
  const geometry = useMemo(() => new THREE.IcosahedronGeometry(0.62, 0), []);
  const materials = useMemo(
    () =>
      [0x91beb4, 0xa9b9bc, 0xe6eceb].map(
        (color) =>
          new THREE.MeshStandardMaterial({
            color,
            metalness: 0.6,
            roughness: 0.4,
            transparent: true,
            opacity: 1,
          }),
      ),
    [],
  );
  useLabDispose(geometry, ...materials);

  useFrame(() => {
    const node = group.current;
    if (!node) return;
    const cycle = reduced ? 0 : time.current % 3;
    const index = Math.floor(cycle);
    const u = clamp01((cycle - index) / 0.72);
    const eased = 1 - Math.pow(1 - u, 3);
    node.rotation.y = -((index + eased) * STEP);
    node.children.forEach((facet, i) => {
      const facing = Math.cos(i * STEP + node.rotation.y);
      const alpha = facing > 0.55 ? 1 : facing > -0.15 ? 0.36 : 0;
      materials[i].opacity = alpha;
      facet.visible = alpha > 0.01;
    });
  });

  return (
    <group ref={group}>
      {[0, 1, 2].map((index) => (
        <mesh
          key={index}
          geometry={geometry}
          material={materials[index]}
          position={[Math.sin(index * STEP) * 2, 0, Math.cos(index * STEP) * 2]}
        />
      ))}
    </group>
  );
}
