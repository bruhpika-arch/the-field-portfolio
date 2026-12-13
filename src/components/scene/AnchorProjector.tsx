"use client";

import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sceneAnchors } from "@/lib/scene-anchors";

/**
 * Projects registered scene anchors to client-space pixels each rendered
 * frame (Swarm Construction §7). Runs inside the Canvas after CameraRig so
 * samples reflect the current camera; writes only to the anchor store —
 * never invalidates (frameloop="demand" owns frame cadence via the
 * ambient ticker / arrival invalidate). Behind-camera anchors are marked
 * invisible so DOM consumers fall back to their fraction paths.
 */
export function AnchorProjector() {
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera, gl }) => {
    const ids = sceneAnchors.ids();
    if (!ids.length) return;
    const rect = gl.domElement.getBoundingClientRect();
    const ts = performance.now();
    for (const id of ids) {
      const object = sceneAnchors.objectFor(id);
      if (!object) continue;
      object.getWorldPosition(tmp);
      tmp.project(camera);
      const visible = tmp.z < 1 && tmp.z > -1;
      sceneAnchors.writeSample(id, {
        x: rect.left + (tmp.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-tmp.y * 0.5 + 0.5) * rect.height,
        visible,
        ts,
      });
    }
  });

  return null;
}
