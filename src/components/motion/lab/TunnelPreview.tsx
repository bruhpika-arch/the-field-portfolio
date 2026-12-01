"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { arcGeometry, useLabDispose, useLabEngine, type LabPreviewProps } from "./shared";

/** FX-07 — 12 partial arcs recede with entry/exit iris over 900 ms. */
export function TunnelPreview({ reduced }: LabPreviewProps) {
  const { time } = useLabEngine("tunnel");
  const group = useRef<THREE.Group>(null);
  const geometry = useMemo(() => arcGeometry(1, 0, 292), []);
  const alloy = useMemo(
    () => new THREE.LineBasicMaterial({ color: 0xa9b9bc, transparent: true, opacity: 0.32 }),
    [],
  );
  const glacier = useMemo(
    () => new THREE.LineBasicMaterial({ color: 0x91beb4, transparent: true, opacity: 0.85 }),
    [],
  );
  useLabDispose(geometry, alloy, glacier);

  useFrame(() => {
    const node = group.current;
    if (!node) return;
    const t = reduced ? 1 : (time.current % 1.8) / 0.9;
    const progress = Math.min(1, t);
    const iris = Math.min(1, progress / 0.2, (1 - progress) / 0.2);
    node.visible = !reduced && progress < 1 && iris > 0.001;
    node.children.forEach((child, index) => {
      child.position.z = -0.4 - index * 0.32 - progress * 1.6;
      child.scale.setScalar(Math.max(0.001, iris * (0.78 + index * 0.045)));
    });
  });

  return (
    <group ref={group} visible={false}>
      {Array.from({ length: 12 }, (_, index) => (
        <lineSegments key={index} geometry={geometry} material={index === 11 ? glacier : alloy} />
      ))}
    </group>
  );
}
