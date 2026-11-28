"use client";

import { useMemo } from "react";
import { sceneConfig } from "@/lib/scene-config";
import { useField } from "@/components/field-provider";
import { createContourVolumeGeometry, createVolumeSamples } from "./geometry";
import { useDispose, type SceneResources } from "./resources";

/**
 * A localized measurement volume around the probe tip. Isolines fade into the
 * void before the ellipsoid edge; there is no full-frame contour wallpaper and
 * no drifting particles. Counts are capped by the manager-owned media budget.
 */
export function ContourField({
  resources,
  tip,
}: {
  resources: SceneResources;
  tip: [number, number, number];
}) {
  const { state } = useField();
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

  return (
    <group>
      <lineSegments geometry={contours} material={resources.materials.contourVolume} />
      {samples > 0 && <points geometry={points} material={resources.materials.volumeSamples} />}
    </group>
  );
}
