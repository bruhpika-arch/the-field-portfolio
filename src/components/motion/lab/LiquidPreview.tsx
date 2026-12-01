"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { createFlowFieldMaterial, type FlowMaterial } from "@/components/scene/shaders";
import { arcGeometry, useLabDispose, useLabEngine, type LabPreviewProps } from "./shared";

/** FX-01 — the FE-01 uLiquid lens reveals a local annotation layer only. */
export function LiquidPreview({ reduced }: LabPreviewProps) {
  const { time } = useLabEngine("liquid");
  const material = useMemo(() => createFlowFieldMaterial() as FlowMaterial, []);
  const materialRef = useRef(material);
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const lensRing = useMemo(() => arcGeometry(0.55, 12, 348), []);
  const ringMaterial = useMemo(
    () => new THREE.LineBasicMaterial({ color: 0xa9b9bc, transparent: true, opacity: 0.4 }),
    [],
  );
  const ringRef = useRef<THREE.LineSegments>(null);
  const ringMaterialRef = useRef(ringMaterial);
  useEffect(() => {
    materialRef.current = material;
    ringMaterialRef.current = ringMaterial;
  }, [material, ringMaterial]);
  useLabDispose(material, geometry, lensRing, ringMaterial);

  useFrame(() => {
    const u = materialRef.current.uniforms;
    const t = time.current;
    const x = 0.5 + Math.sin(t * 0.7) * 0.26;
    const y = 0.5 + Math.cos(t * 0.55) * 0.22;
    u.uTime.value = t;
    u.uAspect.value = 1.5;
    u.uLiquid.value.set(x, y, reduced ? 0 : 1);
    u.uWarp.value = 0;
    u.uTunnel.value = 0;
    if (ringRef.current) {
      ringRef.current.position.set((x - 0.5) * 7.8, (y - 0.5) * 5.2, 0.02);
      ringMaterialRef.current.opacity = reduced ? 0 : 0.4;
    }
  });

  return (
    <group>
      <mesh geometry={geometry} material={material} scale={[7.8, 5.2, 1]} />
      <lineSegments ref={ringRef} geometry={lensRing} material={ringMaterial} />
    </group>
  );
}
