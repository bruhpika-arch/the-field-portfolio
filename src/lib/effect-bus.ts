import type { V3EffectId } from "@/types";

/** Stable short alias used by the V3 spec, lab and QA proof. */
export type EffectId = V3EffectId;

/**
 * V3 effect signals. Ref-based like MotionBus: one writer per frame (the scene
 * ticker calls `advance`), many readers, no React state updates per frame.
 * DOM text remains authoritative — this bus only carries visual state.
 */
export interface EffectSignals {
  time: number;
  /** The single hero effect currently allowed on stage, or null. */
  active: V3EffectId | null;
  liquid: { x: number; y: number; vx: number; vy: number; strength: number };
  /** One-shot triggers, damped back to zero after their beat. */
  disintegration: number;
  genie: number;
  tunnel: number;
  clip: number;
  flip: number;
  carouselIndex: number;
  swarm: number;
}

export interface EffectSnapshot extends EffectSignals {
  time: number;
}

export interface EffectBus {
  readonly signals: EffectSignals;
  activate(id: V3EffectId | null): void;
  setLiquid(x: number, y: number, vx: number, vy: number): void;
  trigger(id: V3EffectId, value: number): void;
  setCarouselIndex(index: number): void;
  setSwarmProgress(progress: number): void;
  advance(dt: number): void;
  snapshot(): EffectSnapshot;
  reset(): void;
}

const TRIGGER_KEYS = [
  "disintegration",
  "genie",
  "tunnel",
  "clip",
  "flip",
] as const;

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

export function createEffectBus(): EffectBus {
  const signals: EffectSignals = {
    time: 0,
    active: null,
    liquid: { x: 0, y: 0, vx: 0, vy: 0, strength: 0 },
    disintegration: 0,
    genie: 0,
    tunnel: 0,
    clip: 0,
    flip: 0,
    carouselIndex: 0,
    swarm: 0,
  };

  return {
    signals,
    activate(id) {
      signals.active = id;
    },
    setLiquid(x, y, vx, vy) {
      signals.liquid.x = clamp(x, -1, 1);
      signals.liquid.y = clamp(y, -1, 1);
      signals.liquid.vx = clamp(vx, -4, 4);
      signals.liquid.vy = clamp(vy, -4, 4);
      signals.liquid.strength = clamp(
        Math.hypot(signals.liquid.vx, signals.liquid.vy) / 0.9,
        0,
        1,
      );
    },
    trigger(id, value) {
      const v = clamp(value, 0, 1);
      if ((TRIGGER_KEYS as readonly string[]).includes(id)) {
        (signals[id as (typeof TRIGGER_KEYS)[number]] as number) = v;
      }
      if (id === "swarm") signals.swarm = v;
    },
    setCarouselIndex(index) {
      signals.carouselIndex = clamp(Math.round(index), 0, 2);
    },
    setSwarmProgress(progress) {
      signals.swarm = clamp(progress, 0, 1);
    },
    advance(dt) {
      const frame = clamp(dt, 0, 0.25);
      signals.time += frame;
      const decay = Math.exp(-frame / 0.35);
      for (const key of TRIGGER_KEYS) {
        signals[key] *= decay;
        if (signals[key] < 0.001) signals[key] = 0;
      }
      signals.liquid.strength *= Math.exp(-frame / 0.5);
      signals.liquid.vx *= decay;
      signals.liquid.vy *= decay;
    },
    snapshot() {
      return {
        ...signals,
        liquid: { ...signals.liquid },
      };
    },
    reset() {
      signals.time = 0;
      signals.active = null;
      signals.liquid.x = 0;
      signals.liquid.y = 0;
      signals.liquid.vx = 0;
      signals.liquid.vy = 0;
      signals.liquid.strength = 0;
      signals.disintegration = 0;
      signals.genie = 0;
      signals.tunnel = 0;
      signals.clip = 0;
      signals.flip = 0;
      signals.carouselIndex = 0;
      signals.swarm = 0;
    },
  };
}
