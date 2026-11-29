"use client";

import { useEffect, useMemo, useRef } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useField } from "@/components/field-provider";
import { tokens } from "@/lib/tokens";
import { sceneConfig } from "@/lib/scene-config";
import type { ProjectSlug } from "@/types";
import { animated } from "./animation-guard";
import { EFFECT_EVENT, type EffectEventDetail } from "./effects-gate";
import { boostScene } from "./scene-boost";
import { createVolumeSamples } from "@/components/scene/geometry";
import { useDispose } from "@/components/scene/resources";
import { stationOffset } from "@/components/scene/StationApparatus";

type Vec3 = [number, number, number];

function burstCentre(
  sceneMode: string,
  station: ProjectSlug | null,
  pathStation: ProjectSlug | null,
): Vec3 {
  if (sceneMode === "inspector" || sceneMode === "stations") {
    // On a direct inspector boot `activeStation` may be null while the camera
    // uses the generic inspector preset (target 0,0,0); anchor there and shift
    // right into the x330..750 crop. With a selected station, shift from its
    // own centre so the burst tracks the camera target.
    const known = station ?? pathStation;
    const offset = known ? stationOffset(known) : null;
    if (offset) return [offset[0] + 1.2, offset[1] + 0.02, offset[2] + 0.35];
    return [1.2, 0.05, 0];
  }
  // Hero probe tip: assembly group offset [0.72,0,0] + local PROBE_TIP.
  return [1.34, -0.34, 0.92];
}

/**
 * FX-04 production engine. Uses the SAME deterministic `createVolumeSamples`
 * buffer and the existing tier budget (24 / 12 / 0), never a new particle
 * system or a new hue. The points travel precomputed arcs into the probe-tip
 * ellipsoid and back (0.72 s out + 0.72 s back), driven by the manager bus and
 * the advisory `field:v3-effect` event. Reduced/OFF render no particles.
 */
export function DisintegrationBurst() {
  const { state, effectBus } = useField();
  const pathname = usePathname();
  const invalidate = useThree((s) => s.invalidate);
  const live = animated(state);
  const count = live ? sceneConfig.particles[state.media] : 0;
  const pathStation = (pathname.match(/^\/research\/(parallm-pybamm|cheme-llm|battery-thermal)/)?.[1] ?? null) as ProjectSlug | null;

  const geometry = useMemo(() => createVolumeSamples(count, [0, 0, 0]), [count]);
  const base = useMemo(
    () => Float32Array.from(geometry.attributes.position.array as ArrayLike<number>),
    [geometry],
  );
  const target = useMemo(() => {
    const out = new Float32Array(base.length);
    for (let i = 0; i < base.length; i += 3) {
      out[i] = base[i] * 0.08;
      out[i + 1] = base[i + 1] * 0.08;
      out[i + 2] = base[i + 2] * 0.08;
    }
    return out;
  }, [base]);

  // One static arc per sample: a two-segment bow from surface to tip. Built
  // once from the same buffer; no geometry is created in a frame loop.
  const arcGeometry = useMemo(() => {
    const positions: number[] = [];
    const half = 0.07;
    for (let i = 0; i < base.length; i += 3) {
      const ax = base[i];
      const ay = base[i + 1];
      const az = base[i + 2];
      const bx = target[i];
      const by = target[i + 1];
      const bz = target[i + 2];
      const mx = (ax + bx) * 0.5;
      const my = (ay + by) * 0.5 + 0.12 * (i % 2 === 0 ? 1 : -1);
      const mz = (az + bz) * 0.5;
      const ribbon = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const length = Math.max(0.0001, Math.hypot(dx, dy));
        const nx = (-dy / length) * half;
        const ny = (dx / length) * half;
        positions.push(
          x1 + nx, y1 + ny, z1, x1 - nx, y1 - ny, z1, x2 + nx, y2 + ny, z2,
          x1 - nx, y1 - ny, z1, x2 - nx, y2 - ny, z2, x2 + nx, y2 + ny, z2,
        );
      };
      ribbon(ax, ay, az, mx, my, mz);
      ribbon(mx, my, mz, bx, by, bz);
    }
    const arc = new THREE.BufferGeometry();
    arc.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    return arc;
  }, [base, target]);

  const pointsMaterial = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: tokens.frost,
        size: 0.2,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    [],
  );
  const arcMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: tokens.alloy,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [],
  );
  useDispose(geometry);
  useDispose(arcGeometry);
  useDispose(pointsMaterial);
  useDispose(arcMaterial);

  const progress = useRef({ value: 0 });
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const lastTrigger = useRef(0);
  const points = useRef<THREE.Points>(null);
  const arcs = useRef<THREE.Mesh>(null);
  const group = useRef<THREE.Group>(null);
  const geometryRef = useRef(geometry);
  const pointsRef = useRef(pointsMaterial);
  const arcRef = useRef(arcMaterial);
  useEffect(() => {
    geometryRef.current = geometry;
    pointsRef.current = pointsMaterial;
    arcRef.current = arcMaterial;
  }, [geometry, pointsMaterial, arcMaterial]);

  const startBeat = () => {
    if (!live || count === 0) return;
    timeline.current?.kill();
    progress.current.value = 0;
    boostScene(true);
    timeline.current = gsap
      .timeline({
        onUpdate: invalidate,
        onComplete: () => {
          progress.current.value = 0;
          boostScene(false);
          invalidate();
        },
      })
      // V04: out 0.5 s + back 0.6 s (each <=900 ms), total 1.3 s <=1.8 s.
      // A short 0.2 s dwell keeps the peak legible without a long residual.
      .to(progress.current, { value: 1, duration: 0.25, ease: "power2.out" })
      .to(progress.current, { value: 1, duration: 1.0 })
      .to(progress.current, { value: 0, duration: 0.5, ease: "power2.inOut" });
  };

  useEffect(() => {
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<EffectEventDetail>).detail;
      if (!detail || detail.id !== "disintegration") return;
      if (detail.action === "end") {
        timeline.current?.kill();
        timeline.current = null;
        progress.current.value = 0;
        boostScene(false);
        invalidate();
        return;
      }
      startBeat();
    };
    window.addEventListener(EFFECT_EVENT, listener);
    return () => {
      window.removeEventListener(EFFECT_EVENT, listener);
      timeline.current?.kill();
      boostScene(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, count, invalidate]);

  useFrame(() => {
    const centre = burstCentre(state.sceneMode, state.activeStation, pathStation);
    const inspection = state.sceneMode === "inspector" || state.sceneMode === "stations";
    if (group.current) {
      group.current.position.set(...centre);
      group.current.scale.setScalar(inspection ? 2.0 : 1);
    }
    const signal = effectBus.signals.disintegration;
    if (live && signal > 0.5 && lastTrigger.current <= 0.5 && !timeline.current) startBeat();
    lastTrigger.current = signal;

    const dispersion = live ? progress.current.value : 0;
    const active = dispersion > 0.0005 && count > 0;
    if (points.current) points.current.visible = active;
    if (arcs.current) arcs.current.visible = active;
    if (!active) {
      // Exact control frame: no residue after the beat (QA rest <=0.5).
      const attribute = geometryRef.current.attributes.position as THREE.BufferAttribute;
      const array = attribute.array as Float32Array;
      array.set(base);
      attribute.needsUpdate = true;
      pointsRef.current.opacity = 0;
      arcRef.current.opacity = 0;
      return;
    }

    const attribute = geometryRef.current.attributes.position as THREE.BufferAttribute;
    const array = attribute.array as Float32Array;
    for (let i = 0; i < base.length; i += 3) {
      const bow = Math.sin(dispersion * Math.PI) * 0.06 * (i % 2 === 0 ? 1 : -1);
      array[i] = base[i] + (target[i] - base[i]) * dispersion;
      array[i + 1] = base[i + 1] + (target[i + 1] - base[i + 1]) * dispersion + bow;
      array[i + 2] = base[i + 2] + (target[i + 2] - base[i + 2]) * dispersion;
    }
    attribute.needsUpdate = true;
    // V04: only the inspector/research path needs more in-crop signal at the
    // software tier's DPR 0.85. Same <=24/12/0 samples and token colours; the
    // hero path keeps its verified magnitude and ambient-relative rest.
    pointsRef.current.opacity = inspection
      ? Math.min(1, 0.9 + 0.1 * dispersion)
      : 0.6 + 0.4 * dispersion;
    pointsRef.current.size = inspection
      ? 0.34 + 0.14 * dispersion
      : 0.2 + 0.1 * dispersion;
    arcRef.current.opacity = (inspection ? 0.35 : 0.34) * dispersion;
  });

  if (count === 0) return null;
  return (
    <group ref={group}>
      <points ref={points} geometry={geometry} material={pointsMaterial} visible={false} />
      <mesh ref={arcs} geometry={arcGeometry} material={arcMaterial} visible={false} />
    </group>
  );
}
