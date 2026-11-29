"use client";

import { useEffect, useMemo, useRef } from "react";
import { gsap } from "gsap";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useField } from "@/components/field-provider";
import { animated } from "./animation-guard";
import { useDispose, type SceneResources } from "@/components/scene/resources";

const ARC_DEG = 292; // visible gaps; never a full circle
const SEGMENTS = 48;

function partialArcGeometry(radius: number): THREE.BufferGeometry {
  const positions: number[] = [];
  for (let i = 0; i < SEGMENTS; i += 1) {
    const a = (i / SEGMENTS) * ARC_DEG * (Math.PI / 180);
    const b = ((i + 1) / SEGMENTS) * ARC_DEG * (Math.PI / 180);
    positions.push(
      Math.cos(a) * radius, Math.sin(a) * radius, 0,
      Math.cos(b) * radius, Math.sin(b) * radius, 0,
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

/**
 * FX-07 — 12 partial Alloy arcs receding along -Z with an entry/exit iris,
 * total 900 ms. Triggered only by a >1 facet jump (advisory event → bus).
 * Cold palette only: Alloy <=0.35 alpha plus one Glacier path ring.
 */
export function TunnelTransition({
  resources,
  compact,
}: {
  resources: SceneResources;
  compact: boolean;
}) {
  const { state, effectBus } = useField();
  const live = animated(state);
  // M3: the travel path always uses all 12 partial arcs, including software.
  // Compact tiers only trim the tail scale after the beat, never the ring count.
  const count = 12;
  const geometry = useMemo(() => partialArcGeometry(2.4), []);
  const alloy = useMemo(() => {
    const material = resources.materials.path.clone();
    material.opacity = 0.34; // Alloy <=0.35, never a glow
    return material;
  }, [resources.materials.path]);
  const glacier = useMemo(() => resources.materials.pathActive, [resources.materials.pathActive]);
  useDispose([geometry, alloy]);

  const envelope = useRef({ value: 0 });
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const last = useRef(0);
  const group = useRef<THREE.Group>(null);

  useEffect(
    () => () => {
      timeline.current?.kill();
    },
    [],
  );

  useFrame(() => {
    const visible = live && effectBus.signals.tunnel > 0.5 && last.current <= 0.5;
    if (visible) {
      timeline.current?.kill();
      envelope.current.value = 0;
      timeline.current = gsap
        .timeline()
        .to(envelope.current, { value: 1, duration: 0.9, ease: "none" });
    }
    last.current = effectBus.signals.tunnel;
    if (!live) {
      timeline.current?.kill();
      envelope.current.value = 0;
    }

    const node = group.current;
    if (!node) return;
    const progress = envelope.current.value;
    // 180 ms entry iris and 180 ms exit iris; fully hidden at rest.
    const iris = Math.min(1, progress / 0.2, (1 - progress) / 0.2);
    node.visible = progress > 0.001 && iris > 0.001;
    node.children.forEach((child, index) => {
      child.position.z = -0.6 - index * 0.28 - progress * 2.2;
      child.rotation.z = index * 0.18 + progress * 0.7;
      const scale = Math.max(0.001, iris * (0.8 + index * 0.05) * (compact ? 0.9 : 1));
      child.scale.setScalar(scale);
    });
  });

  return (
    <group ref={group} visible={false}>
      {Array.from({ length: count }, (_, index) => (
        <lineSegments
          key={index}
          geometry={geometry}
          material={index === count - 1 ? glacier : alloy}
        />
      ))}
    </group>
  );
}
