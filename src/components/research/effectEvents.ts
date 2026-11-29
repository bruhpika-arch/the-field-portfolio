"use client";

import { useEffect, useState } from "react";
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

/**
 * A tiny lifecycle owner for advisory effects. Every `start` is paired with an
 * `end`, including on reset, route change or unmount — the V11 handoff contract
 * requires no orphan hero. Timers are cleared on reset so a newer selection
 * cannot leave two heroes overlapping.
 */
export interface EffectTimeline {
  start(id: V3EffectId, value?: number): void;
  end(id: V3EffectId, value?: number): void;
  after(ms: number, fn: () => void): void;
  reset(): void;
}

export function createEffectTimeline(): EffectTimeline {
  const timers = new Set<number>();
  const active = new Map<V3EffectId, number | undefined>();

  return {
    start(id, value) {
      if (active.has(id)) return;
      emitV3Effect(id, "start", value);
      active.set(id, value);
    },
    end(id, value) {
      if (!active.has(id)) return;
      const stored = active.get(id);
      active.delete(id);
      emitV3Effect(id, "end", value ?? stored);
    },
    after(ms, fn) {
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        fn();
      }, ms);
      timers.add(timer);
    },
    reset() {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
      // Reverse start order so a handoff reads as a clean sequence.
      [...active.keys()].reverse().forEach((id) => {
        emitV3Effect(id, "end", active.get(id));
      });
      active.clear();
    },
  };
}

/** One timeline per component instance, ended on unmount. */
export function useEffectTimeline(): EffectTimeline {
  const [timeline] = useState(createEffectTimeline);
  useEffect(() => () => timeline.reset(), [timeline]);
  return timeline;
}

/** V11 handoff timings: genie at the boundary, clip ≥200 ms after genie end. */
export const GENIE_MS = 280;
export const HANDOFF_MS = 220;
export const CLIP_MS = 420;
export const TUNNEL_MS = 900;

/**
 * Advisory station travel. FX-02 (flythrough) is the ambient layer; genie owns
 * the phase boundary and hands off to clip for a facet hop or tunnel for a
 * cross-facet jump (>1 facet). Only one hero is ever active at a time.
 */
export function dispatchTravelEffects(
  timeline: EffectTimeline,
  distance: number,
  animated: boolean,
  flythroughAlreadyActive: boolean | (() => boolean) = false,
): void {
  if (distance === 0) return;
  const alreadyActive =
    typeof flythroughAlreadyActive === "function"
      ? flythroughAlreadyActive()
      : flythroughAlreadyActive;
  const tunnel = distance > 1;
  const id = tunnel ? "tunnel" : "clip";
  const value = tunnel ? 1 : undefined;
  timeline.reset();
  // FX-02 is ambient beneath the heroes; do not start a second one.
  const ownsFlythrough = !alreadyActive;
  if (ownsFlythrough) timeline.start("flythrough");
  timeline.start("genie");
  if (!animated) {
    timeline.end("genie");
    if (ownsFlythrough) timeline.end("flythrough");
    timeline.start(id, value);
    timeline.end(id, value);
    return;
  }
  timeline.after(GENIE_MS, () => {
    timeline.end("genie");
    timeline.after(HANDOFF_MS, () => {
      timeline.start(id, value);
      timeline.after(tunnel ? TUNNEL_MS : CLIP_MS, () => {
        timeline.end(id, value);
        if (ownsFlythrough) timeline.end("flythrough");
      });
    });
  });
}
