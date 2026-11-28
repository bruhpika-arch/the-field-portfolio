import type { MediaMode } from "@/types";

/** Performance budgets per rendering tier. Owned by the manager; consumed by the 3D engineer. */
export const sceneConfig = {
  particles: { desktop: 360, tablet: 140, mobile: 48 } as Record<MediaMode, number>,
  dpr: { desktop: [1, 2], tablet: [1, 1.5], mobile: [1, 1.25] } as Record<MediaMode, [number, number]>,
  camera: {
    field: { position: [0, 0.4, 8.6], target: [0, 0, 0] },
    stations: { position: [0, 1.1, 11.5], target: [0, 0, 0] },
    inspector: { position: [-1.6, 0.2, 6.2], target: [0, 0, 0] },
    quiet: { position: [0, 0, 12], target: [0, 0, 0] },
  } as Record<string, { position: [number, number, number]; target: [number, number, number] }>,
  contourLines: { desktop: 26, tablet: 16, mobile: 9 } as Record<MediaMode, number>,
  reducedMotionDuration: 0.01,
} as const;
