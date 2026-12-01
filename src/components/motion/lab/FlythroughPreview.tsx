"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useLabDispose, useLabEngine, type LabPreviewProps } from "./shared";

const WAYPOINTS: readonly [number, number, number][] = [
  [0, 0, 3.2], [0.7, 0.2, 2.2], [1.2, -0.1, 0], [0, 0.6, -2.2], [-0.4, 0.2, -3.4], [0, 0, -4.6],
];

/** FX-02 — one reversible, scroll-bound track through six waypoints. */
export function FlythroughPreview({ reduced }: LabPreviewProps) {
  const { time } = useLabEngine("flythrough");
  const probe = useRef<THREE.Mesh>(null);
  const ringGeometry = useMemo(() => new THREE.TorusGeometry(0.3, 0.012, 6, 40, Math.PI * 1.55), []);
  const ringMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: 0xa9b9bc, transparent: true, opacity: 0.4 }),
    [],
  );
  const probeGeometry = useMemo(() => new THREE.OctahedronGeometry(0.14), []);
  const probeMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: 0x91beb4, metalness: 0.7, roughness: 0.3 }),
    [],
  );
  useLabDispose(ringGeometry, ringMaterial, probeGeometry, probeMaterial);

  useFrame(() => {
    const mesh = probe.current;
    if (!mesh) return;
    const t = reduced ? 1 : (Math.sin(time.current * 0.45) + 1) / 2;
    const scaled = t * (WAYPOINTS.length - 1);
    const index = Math.min(WAYPOINTS.length - 2, Math.floor(scaled));
    const u = scaled - index;
    const from = WAYPOINTS[index];
    const to = WAYPOINTS[index + 1];
    mesh.position.set(
      from[0] + (to[0] - from[0]) * u,
      from[1] + (to[1] - from[1]) * u,
      from[2] + (to[2] - from[2]) * u,
    );
  });

  return (
    <group>
      {WAYPOINTS.map((point, index) => (
        <mesh key={index} geometry={ringGeometry} material={ringMaterial} position={point} />
      ))}
      <mesh ref={probe} geometry={probeGeometry} material={probeMaterial} />
    </group>
  );
}
