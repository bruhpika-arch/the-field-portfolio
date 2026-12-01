"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useLabDispose, useLabEngine, type LabPreviewProps } from "./shared";

const AGENTS = 6;

/** FX-10 — six proxy traces draw in order over <=6 s; no DOM is generated. */
export function SwarmPreview({ reduced }: LabPreviewProps) {
  const { time } = useLabEngine("swarm");
  const traces = useRef<Array<THREE.LineSegments | null>>([]);
  const geometries = useMemo(
    () =>
      Array.from({ length: AGENTS }, (_, index) => {
        const y = 1.6 - index * 0.64;
        const points: number[] = [];
        for (let i = 0; i < 32; i += 1) {
          const a = -1.4 + (i / 31) * 2.8;
          const b = -1.4 + ((i + 1) / 31) * 2.8;
          points.push(a, y + Math.sin(a * 2 + index) * 0.08, 0, b, y + Math.sin(b * 2 + index) * 0.08, 0);
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
        return geometry;
      }),
    [],
  );
  const materials = useMemo(
    () =>
      Array.from({ length: AGENTS }, (_, index) =>
        new THREE.LineBasicMaterial({
          color: index === AGENTS - 1 ? 0x91beb4 : 0xa9b9bc,
          transparent: true,
          opacity: 0.5,
        }),
      ),
    [],
  );
  useLabDispose(...geometries, ...materials);

  useFrame(() => {
    const t = reduced ? 1 : Math.min(1, time.current / 6);
    traces.current.forEach((trace, index) => {
      if (!trace) return;
      const local = Math.min(1, Math.max(0, (t - index * 0.16) / 0.34));
      trace.scale.x = local;
      materials[index].opacity = local * (index === AGENTS - 1 ? 0.85 : 0.5);
    });
  });

  return (
    <group>
      {geometries.map((geometry, index) => (
        <lineSegments
          key={index}
          ref={(node) => {
            traces.current[index] = node;
          }}
          geometry={geometry}
          material={materials[index]}
        />
      ))}
    </group>
  );
}
