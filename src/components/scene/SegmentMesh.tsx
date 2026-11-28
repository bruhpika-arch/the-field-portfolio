"use client";

import { useMemo } from "react";
import * as THREE from "three";

type Vec3 = [number, number, number];

/**
 * A reusable member between two points. Cylinder/cone geometries are built
 * along +Y, so the transform rotates that axis onto the segment direction.
 * Used for truss members, probe shafts and gantry braces.
 */
export function SegmentMesh({
  from,
  to,
  thickness,
  geometry,
  material,
}: {
  from: Vec3;
  to: Vec3;
  thickness: number;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
}) {
  const [fromX, fromY, fromZ] = from;
  const [toX, toY, toZ] = to;
  const transform = useMemo(() => {
    const start = new THREE.Vector3(fromX, fromY, fromZ);
    const end = new THREE.Vector3(toX, toY, toZ);
    const direction = end.clone().sub(start);
    const length = direction.length();
    const quaternion = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.normalize(),
    );
    return {
      position: [(start.x + end.x) / 2, (start.y + end.y) / 2, (start.z + end.z) / 2] as Vec3,
      quaternion,
      scale: [thickness, length, thickness] as Vec3,
    };
  }, [fromX, fromY, fromZ, toX, toY, toZ, thickness]);

  return (
    <mesh
      geometry={geometry}
      material={material}
      position={transform.position}
      quaternion={transform.quaternion}
      scale={transform.scale}
    />
  );
}
