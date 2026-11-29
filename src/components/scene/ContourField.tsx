"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { BufferAttribute, Group } from "three";
import { useField } from "@/components/field-provider";
import { sceneConfig } from "@/lib/scene-config";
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
  const { state, motionBus } = useField();
  const { valuesRef } = useArrival();
  const size = useThree((s) => s.size);
  const full = state.motion === "full";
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
    materialsRef.current.contourVolume.opacity = 0.5 * v.contour;
    materialsRef.current.volumeSamples.opacity = 0.4 * v.contour;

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

      array[index] = bx + guidedX + offsets.current[i * 2];
      array[index + 1] = by + guidedY + offsets.current[i * 2 + 1];
      array[index + 2] = bz + guidedZ;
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
