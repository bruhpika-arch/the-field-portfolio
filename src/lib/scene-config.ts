import type { MediaMode } from "@/types";

/** Performance budgets per rendering tier. Owned by the manager; consumed by the 3D engineer. */
export const sceneConfig = {
  // Art direction: a localized measurement volume, never a particle wallpaper.
  particles: { desktop: 24, tablet: 12, mobile: 0 } as Record<MediaMode, number>,
  dpr: { desktop: [1, 2], tablet: [1, 1.5], mobile: [1, 1.25] } as Record<MediaMode, [number, number]>,
  camera: {
    // Three-quarter presentation comes mostly from the assembly's own yaw;
    // the camera sits closer than the stations and right of the object centre
    // so the hero fills the frame without centring a silhouette.
    field: { position: [0.68, 0.4, 7.05], target: [0.3, -0.08, 0] },
    stations: { position: [0, 0.6, 9.2], target: [0, -0.3, 0] },
    inspector: { position: [-1.6, 0.2, 6.2], target: [0, 0, 0] },
    quiet: { position: [0, 0, 12], target: [0, 0, 0] },
  } as Record<string, { position: [number, number, number]; target: [number, number, number] }>,
  contourLines: { desktop: 7, tablet: 6, mobile: 4 } as Record<MediaMode, number>,
  /** One coordinated invalidation loop; active only in FULL motion while visible. */
  ambientTicker: { desktopFps: 60, compactFps: 30 },
  reducedMotionDuration: 0.01,
} as const;
