"use client";

import { useEffect, useMemo, useRef } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useField } from "@/components/field-provider";
import { tokens } from "@/lib/tokens";
import { animated } from "./animation-guard";
import { EFFECT_EVENT, type EffectEventDetail } from "./effects-gate";
import { boostScene } from "./scene-boost";
import { useDispose } from "@/components/scene/resources";
import { stationOffset } from "@/components/scene/StationApparatus";
import type { ProjectSlug } from "@/types";

const ARC_DEG = 292; // visible gaps; never a full circle
const SEGMENTS = 48;

/** A partial ring band (visible gap, machined thickness), never a full circle. */
function partialArcGeometry(radius: number, halfWidth: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const at = (angle: number, offset: number): [number, number, number] => [
    Math.cos(angle) * (radius + offset),
    Math.sin(angle) * (radius + offset),
    0,
  ];
  for (let i = 0; i < SEGMENTS; i += 1) {
    const a = (i / SEGMENTS) * ARC_DEG * (Math.PI / 180);
    const b = ((i + 1) / SEGMENTS) * ARC_DEG * (Math.PI / 180);
    const a0 = at(a, -halfWidth);
    const a1 = at(a, halfWidth);
    const b0 = at(b, -halfWidth);
    const b1 = at(b, halfWidth);
    positions.push(...a0, ...a1, ...b1, ...a0, ...b1, ...b0);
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
export function TunnelTransition({ compact }: { compact: boolean }) {
  const { state, effectBus } = useField();
  const pathname = usePathname();
  const invalidate = useThree((s) => s.invalidate);
  const live = animated(state);
  // M3: the travel path always uses all 12 partial arcs, including software.
  // Compact tiers only trim the tail scale after the beat, never the ring count.
  const count = 12;
  const geometry = useMemo(() => partialArcGeometry(6.0, 0.62), []);
  const alloy = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: tokens.alloy,
        transparent: true,
        opacity: 0.35, // Alloy <=0.35, never a glow
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [],
  );
  const glacier = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: tokens.glacier,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [],
  );
  useDispose([geometry, alloy, glacier]);

  const envelope = useRef({ value: 0 });
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const last = useRef(0);
  const group = useRef<THREE.Group>(null);

  const startBeat = () => {
    if (!live) return;
    timeline.current?.kill();
    envelope.current.value = 0;
    boostScene(true);
    timeline.current = gsap
      .timeline({
        onUpdate: invalidate,
        onComplete: () => {
          boostScene(false);
          invalidate();
        },
      })
      .to(envelope.current, { value: 1, duration: 0.9, ease: "none" });
  };

  useEffect(() => {
    // The advisory event is the reliable source: the damped bus trigger can
    // decay before the next demand-ticker frame and be missed entirely.
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<EffectEventDetail>).detail;
      if (!detail || detail.id !== "tunnel" || detail.action === "end") return;
      startBeat();
    };
    window.addEventListener(EFFECT_EVENT, listener);
    return () => {
      window.removeEventListener(EFFECT_EVENT, listener);
      timeline.current?.kill();
      boostScene(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, invalidate]);

  useFrame(() => {
    const visible = live && effectBus.signals.tunnel > 0.5 && last.current <= 0.5;
    if (visible) startBeat();
    last.current = effectBus.signals.tunnel;
    if (!live) {
      timeline.current?.kill();
      envelope.current.value = 0;
      boostScene(false);
    }

    const node = group.current;
    if (!node) return;
    // Anchor the receding arcs in front of the current camera target and
    // shifted right into the mandated crop, on both the overview and a station
    // inspector. No extra light, hue or geometry is introduced.
    const slug = (state.activeStation ??
      state.selected ??
      pathname.match(/^\/research\/(parallm-pybamm|cheme-llm|battery-thermal)/)?.[1] ??
      null) as ProjectSlug | null;
    const offset = slug ? stationOffset(slug) : null;
    node.position.set(
      offset ? offset[0] + 0.8 : 2.8,
      offset ? offset[1] + 0.1 : 0,
      offset ? offset[2] + 0.2 : 0,
    );
    // A station camera is much closer than the overview, so shrink the same
    // 12 machined bands to stay inside the frustum during a >1-facet jump.
    node.scale.setScalar(offset ? 0.5 : 1);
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
        <mesh
          key={index}
          geometry={geometry}
          material={index === count - 1 ? glacier : alloy}
        />
      ))}
    </group>
  );
}
