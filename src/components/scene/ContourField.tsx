"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useField } from "@/components/field-provider";
import { sceneConfig } from "@/lib/scene-config";
import { createContourGeometry } from "./geometry";
import { useDispose, type SceneResources } from "./resources";

/** A measured-looking isoline field behind the instrument. */
export function ContourField({ resources }: { resources: SceneResources }) {
  const { state } = useField();
  const groupRef = useRef<THREE.Group>(null);
  const count = sceneConfig.contourLines[state.media];

  const near = useMemo(() => createContourGeometry(count, -3.4, 0.35), [count]);
  const far = useMemo(
    () => createContourGeometry(Math.max(4, Math.round(count * 0.55)), -5.1, 1.2),
    [count],
  );

  useDispose(near);
  useDispose(far);

  useFrame(({ clock }) => {
    if (state.motion === "reduced" || !groupRef.current) return;
    // Slow, bounded depth drift only — the field never churns.
    groupRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.06) * 0.012;
    groupRef.current.position.z = Math.sin(clock.elapsedTime * 0.09) * 0.06;
  });

  return (
    <group ref={groupRef}>
      <lineSegments geometry={far} material={resources.materials.contourFar} />
      <lineSegments geometry={near} material={resources.materials.contour} />
    </group>
  );
}
