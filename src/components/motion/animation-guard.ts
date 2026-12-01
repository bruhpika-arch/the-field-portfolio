import type { FieldState } from "@/types";
import { sceneConfig } from "@/lib/scene-config";

/**
 * Canonical V3 animation guard. `state.motion === "full"` alone is not enough:
 * OFF resolves to effective "reduced" with `motionOff === true`.
 */
export const animated = (state: FieldState): boolean =>
  state.motion === "full" && !state.motionOff;

/** Reduced and OFF write the same final state synchronously (or ≤10 ms). */
export const settleDuration = (state: FieldState): number =>
  animated(state) ? 0 : sceneConfig.reducedMotionDuration;
