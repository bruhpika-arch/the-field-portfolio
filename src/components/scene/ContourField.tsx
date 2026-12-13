"use client";

import { useEffect, useMemo, useRef } from "react";
import { gsap } from "gsap";
import { useFrame, useThree } from "@react-three/fiber";
import type { BufferAttribute, Group } from "three";
import { useField } from "@/components/field-provider";
import { sceneConfig } from "@/lib/scene-config";
import { animated } from "@/components/motion/animation-guard";
import { useArrival } from "./arrival";
import { createContourVolumeGeometry, createVolumeSamples } from "./geometry";
import { useDispose, type SceneResources } from "./resources";

/**
 * A localized measurement volume around the probe tip. Isolines fade into the
 * void before the ellipsoid edge; there is no full-frame contour wallpaper and
 * no drifting particle lattice. Sample points make guided passes and ease
 * toward a fine pointer by <=0.18 world units within radius 1.5.
 */
export function ContourField({
  resources,
  tip,
}: {
  resources: SceneResources;
  tip: [number, number, number];
}) {
  const { state, motionBus, effectBus } = useField();
  const { valuesRef } = useArrival();
  const size = useThree((s) => s.size);
  const full = animated(state);
  const lines = sceneConfig.contourLines[state.media];
  const samples = sceneConfig.particles[state.media];
  const [tipX, tipY, tipZ] = tip;

  const contours = useMemo(
    () => createContourVolumeGeometry(lines, [tipX, tipY, tipZ]),
    [lines, tipX, tipY, tipZ],
  );
  const points = useMemo(
    () => createVolumeSamples(samples, [tipX, tipY, tipZ]),
    [samples, tipX, tipY, tipZ],
  );

  useDispose(contours);
  useDispose(points);

  const contourGroup = useRef<Group | null>(null);
  const materialsRef = useRef(resources.materials);
  const pointsRef = useRef(points);
  useEffect(() => {
    materialsRef.current = resources.materials;
    pointsRef.current = points;
  }, [resources, points]);
  const basePositions = useMemo(
    () => Float32Array.from(points.attributes.position.array as ArrayLike<number>),
    [points],
  );
  const offsets = useRef(new Float32Array(samples * 2));

  // FX-04: each of the existing (<=24) sample points gets one deterministic
  // arc toward the probe-tip ellipsoid. No new particle system, no random
  // drift — the same buffer is displaced along a precomputed out+back path.
  const arcTargets = useMemo(() => {
    const out = new Float32Array(samples * 3);
    for (let i = 0; i < samples; i += 1) {
      const index = i * 3;
      out[index] = tipX + (basePositions[index] - tipX) * 0.06;
      out[index + 1] = tipY + (basePositions[index + 1] - tipY) * 0.06;
      out[index + 2] = tipZ + (basePositions[index + 2] - tipZ) * 0.06;
    }
    return out;
  }, [basePositions, samples, tipX, tipY, tipZ]);
  const arc = useRef({ value: 0 });
  const arcTl = useRef<gsap.core.Timeline | null>(null);
  const lastDisintegration = useRef(0);
  useEffect(
    () => () => {
      arcTl.current?.kill();
    },
    [],
  );

  useFrame((_, delta) => {
    const v = valuesRef.current;
    const signals = motionBus.signals;
    const time = full ? signals.time : 0;
    const energy = full ? signals.energy : 0;
    const step = Math.min(Math.max(delta, 0), 0.05);

    // FE-03-style contour breathing: <=3% spacing, with a small ambient
    // baseline so the field is legible at rest and E scales within the cap.
    const breathe = 1 + Math.sin(time * 2.4) * (0.024 + energy * 0.006);
    if (contourGroup.current) {
      contourGroup.current.scale.setScalar(breathe);
      contourGroup.current.position.set(
        tipX * (1 - breathe),
        tipY * (1 - breathe),
        tipZ * (1 - breathe),
      );
    }
    // Triggered by `field:v3-effect {id:"disintegration"}` via the gate, or by
    // above-threshold momentum. GSAP owns only the scalar; this frame loop owns
    // the buffer. Reduced/mobile apply the same end frame without particles.
    const disintegration = effectBus.signals.disintegration;
    if (disintegration > 0.5 && lastDisintegration.current <= 0.5) {
      arcTl.current?.kill();
      if (full && samples > 0) {
        arcTl.current = gsap
          .timeline()
          .to(arc.current, { value: 1, duration: 0.9, ease: "power2.out" })
          .to(arc.current, { value: 0, duration: 0.9, ease: "power2.inOut" });
      } else {
        arc.current.value = 0;
      }
    }
    lastDisintegration.current = disintegration;
    const dispersion = arc.current.value;

    materialsRef.current.contourVolume.opacity = 0.55 * v.contour * (1 - 0.76 * dispersion);
    // The same 24 points grow brighter on their way into the tip; no new
    // buffer, hue or particle system is introduced.
    materialsRef.current.volumeSamples.opacity = Math.min(1, 0.5 * v.contour * (1 + 1.4 * dispersion));
    materialsRef.current.volumeSamples.size = 0.018 + 0.026 * dispersion;

    if (samples === 0) return;
    const attribute = pointsRef.current.attributes.position as BufferAttribute;
    const array = attribute.array as Float32Array;
    const pointer = signals.pointerSmoothed;
    const halfHeight = Math.tan((38 * Math.PI) / 360) * 7.2;
    const halfWidth = halfHeight * (size.width / Math.max(1, size.height));
    const pointerActive = full && signals.pointerActive ? 1 : 0;
    const pointerX = pointer.x * halfWidth;
    const pointerY = -pointer.y * halfHeight;
    const damp = 1 - Math.exp(-step / 0.12);

    for (let i = 0; i < samples; i += 1) {
      const index = i * 3;
      const bx = basePositions[index];
      const by = basePositions[index + 1];
      const bz = basePositions[index + 2];
      const angle = Math.atan2(bz - tipZ, bx - tipX);
      const pass = time * 0.35 + i * 0.71;
      const guidedX = Math.cos(angle) * 0.05 * Math.sin(pass);
      const guidedY = 0.022 * Math.cos(pass);
      const guidedZ = Math.sin(angle) * 0.04 * Math.sin(pass);

      let targetX = 0;
      let targetY = 0;
      if (pointerActive) {
        const dx = pointerX - bx;
        const dy = pointerY - by;
        const distance = Math.hypot(dx, dy);
        if (distance > 0.0001 && distance < 1.5) {
          const amount = 0.18 * (1 - distance / 1.5);
          targetX = (dx / distance) * Math.min(0.18, amount);
          targetY = (dy / distance) * Math.min(0.18, amount);
        }
      }
      offsets.current[i * 2] += (targetX - offsets.current[i * 2]) * damp;
      offsets.current[i * 2 + 1] += (targetY - offsets.current[i * 2 + 1]) * damp;

      const arcLift = Math.sin(dispersion * Math.PI) * 0.12 * (i % 2 === 0 ? 1 : -1);
      array[index] = bx + guidedX + offsets.current[i * 2] + (arcTargets[index] - bx) * dispersion;
      array[index + 1] = by + guidedY + offsets.current[i * 2 + 1] + (arcTargets[index + 1] - by) * dispersion + arcLift;
      array[index + 2] = bz + guidedZ + (arcTargets[index + 2] - bz) * dispersion;
    }
    attribute.needsUpdate = true;
  });

  return (
    <group>
      <group
        ref={(node) => {
          contourGroup.current = node;
        }}
      >
        <lineSegments geometry={contours} material={resources.materials.contourVolume} />
      </group>
      {samples > 0 && <points geometry={points} material={resources.materials.volumeSamples} />}
    </group>
  );
}
