"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useLabDispose, useLabEngine, type LabPreviewProps } from "./shared";

const DEG = Math.PI / 180;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** FX-03 — <=60 deg/s impulse, exp(-3.2 dt) decay, <=900 ms GSAP-style return. */
export function MomentumPreview({ reduced }: LabPreviewProps) {
  const { time, run } = useLabEngine("momentum");
  const group = useRef<THREE.Group>(null);
  const lastRun = useRef(-1);
  const angle = useRef(0);
  const geometry = useMemo(() => new THREE.IcosahedronGeometry(0.9, 1), []);
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ color: 0xa9b9bc, metalness: 0.8, roughness: 0.35 }),
    [],
  );
  const edge = useMemo(() => new THREE.EdgesGeometry(geometry), [geometry]);
  const edgeMaterial = useMemo(
    () => new THREE.LineBasicMaterial({ color: 0xe6eceb, transparent: true, opacity: 0.5 }),
    [],
  );
  useLabDispose(geometry, material, edge, edgeMaterial);

  useFrame((_, delta) => {
    const node = group.current;
    if (!node) return;
    if (run.current !== lastRun.current) {
      lastRun.current = run.current;
      angle.current = 30;
    }
    if (reduced) {
      angle.current = 0;
    } else {
      const step = Math.min(Math.max(delta, 0), 0.05);
      const t = time.current;
      if (t < 0.18) {
        angle.current *= Math.exp(-3.2 * step);
      } else {
        const back = clamp((t - 0.18) / 0.72, 0, 1);
        angle.current = 30 * Math.exp(-3.2 * 0.18) * (1 - back * back * (3 - 2 * back));
      }
    }
    node.rotation.y = clamp(angle.current, -35, 35) * DEG;
  });

  return (
    <group ref={group}>
      <mesh geometry={geometry} material={material} />
      <lineSegments geometry={edge} material={edgeMaterial} />
    </group>
  );
}
