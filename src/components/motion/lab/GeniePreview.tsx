"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { createFlowFieldMaterial, type FlowMaterial } from "@/components/scene/shaders";
import { useLabDispose, useLabEngine, type LabPreviewProps } from "./shared";

/** FX-05 — a bounded vertical domain warp, on for 340 ms at a phase boundary. */
export function GeniePreview({ reduced }: LabPreviewProps) {
  const { time } = useLabEngine("genie");
  const material = useMemo(() => createFlowFieldMaterial() as FlowMaterial, []);
  const materialRef = useRef(material);
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  useEffect(() => {
    materialRef.current = material;
  }, [material]);
  useLabDispose(material, geometry);

  useFrame(() => {
    const t = time.current;
    const cycle = t % 2.2;
    const warp = reduced ? 0 : cycle < 0.34 ? Math.sin((cycle / 0.34) * Math.PI) : 0;
    const u = materialRef.current.uniforms;
    u.uTime.value = t;
    u.uAspect.value = 1.5;
    u.uWarp.value = warp;
    u.uTunnel.value = 0;
    u.uLiquid.value.set(0.5, 0.5, 0);
  });

  return <mesh geometry={geometry} material={material} scale={[7.8, 5.2, 1]} />;
}
