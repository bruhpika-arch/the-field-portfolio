"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useLabDispose, useLabEngine, type LabPreviewProps } from "./shared";

const COUNT = 24;

/** FX-04 — the same <=24 sample buffer travels out and back, never a new cloud. */
export function DisintegrationPreview({ reduced }: LabPreviewProps) {
  const { time } = useLabEngine("disintegration");
  const points = useRef<THREE.Points>(null);
  const { geometry, base, target } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const from = new Float32Array(COUNT * 3);
    const to = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i += 1) {
      const a = i * 2.39996;
      const r = 0.45 + (i % 5) * 0.11;
      const index = i * 3;
      from[index] = Math.cos(a) * r;
      from[index + 1] = Math.sin(a * 1.3) * r * 0.7;
      from[index + 2] = Math.sin(a) * r;
      to[index] = from[index] * 0.12;
      to[index + 1] = from[index + 1] * 0.12;
      to[index + 2] = from[index + 2] * 0.12;
      positions.set(from.subarray(index, index + 3), index);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return { geometry: geo, base: from, target: to };
  }, []);
  const material = useMemo(
    () => new THREE.PointsMaterial({ color: 0xe6eceb, size: 0.045, transparent: true, opacity: 0.7 }),
    [],
  );
  const materialRef = useRef(material);
  useEffect(() => {
    materialRef.current = material;
  }, [material]);
  const tip = useMemo(
    () => new THREE.MeshBasicMaterial({ color: 0x91beb4, transparent: true, opacity: 0.9 }),
    [],
  );
  const tipGeometry = useMemo(() => new THREE.SphereGeometry(0.06, 12, 8), []);
  useLabDispose(geometry, material, tip, tipGeometry);

  useFrame(() => {
    const node = points.current;
    if (!node) return;
    const t = reduced ? 0 : time.current % 1.8;
    const progress = t < 0.9 ? t / 0.9 : (1.8 - t) / 0.9;
    const attribute = node.geometry.attributes.position as THREE.BufferAttribute;
    const array = attribute.array as Float32Array;
    for (let i = 0; i < COUNT * 3; i += 1) {
      array[i] = base[i] + (target[i] - base[i]) * progress;
    }
    attribute.needsUpdate = true;
    materialRef.current.opacity = 0.7 - 0.25 * progress;
  });

  return (
    <group>
      <points ref={points} geometry={geometry} material={material} />
      <mesh material={tip} geometry={tipGeometry} />
    </group>
  );
}
