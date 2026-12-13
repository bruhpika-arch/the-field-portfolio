"use client";

import { useMemo, useRef } from "react";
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
  const rectCache = useRef<{ left: number; top: number; width: number; height: number; w: number; h: number } | null>(null);

  useFrame(({ camera, gl, size }) => {
    const ids = sceneAnchors.ids();
    if (!ids.length) return;
    // getBoundingClientRect every frame forces layout; the canvas stage is
    // fixed, so cache and refresh only when the drawing size changes.
    const cached = rectCache.current;
    if (!cached || cached.w !== size.width || cached.h !== size.height) {
      const r = gl.domElement.getBoundingClientRect();
      rectCache.current = { left: r.left, top: r.top, width: r.width, height: r.height, w: size.width, h: size.height };
    }
    const rect = rectCache.current;
    if (!rect) return;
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
