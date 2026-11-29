"use client";

import { useField } from "@/components/field-provider";
import type { V3EffectId } from "@/types";

export type EffectAction = "start" | "end" | "replay";

export interface V3EffectDetail {
  id: V3EffectId;
  action: EffectAction;
  value?: number;
}

/**
 * Cross-domain sync with the scene. The event is advisory: DOM text stays the
 * source of truth and a listenerless scene never changes reading or navigation.
 * `value` follows the effect's DOM unit (momentum: signed degrees; flip:
 * 1 exploded / 0 assembled; others: 0..1).
 */
export function emitV3Effect(
  id: V3EffectId,
  action: EffectAction,
  value?: number,
): void {
  if (typeof window === "undefined") return;
  const detail: V3EffectDetail =
    value === undefined ? { id, action } : { id, action, value };
  window.dispatchEvent(new CustomEvent("field:v3-effect", { detail }));
}

/** Canonical animation guard: reduced AND explicit OFF both skip animation. */
export function useAnimatedMotion(): boolean {
  const { state } = useField();
  return state.motion === "full" && !state.motionOff;
}
