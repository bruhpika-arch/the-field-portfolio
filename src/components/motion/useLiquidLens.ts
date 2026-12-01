"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { useField } from "@/components/field-provider";
import { animated } from "./animation-guard";
import { EFFECT_EVENT, type EffectEventDetail } from "./effects-gate";

export interface LiquidLens {
  /** Lens centre in FE-01 uv space. */
  x: number;
  y: number;
  /** Reveal strength, 0..1. */
  strength: number;
}

/**
 * FX-01 controller. Fine-pointer position comes from the manager-owned
 * `effectBus.liquid`; the DOM owns touch tap-hold and dispatches
 * `field:v3-effect {id:"liquid", action:"start"|"end"}`, which this hook mirrors
 * into the same final state. No per-frame React state, no hit-target movement.
 */
export function useLiquidLens(): MutableRefObject<LiquidLens> {
  const { state, effectBus } = useField();
  const lens = useRef<LiquidLens>({ x: 0.5, y: 0.5, strength: 0 });
  const held = useRef(0);

  useEffect(() => {
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<EffectEventDetail>).detail;
      if (!detail || detail.id !== "liquid") return;
      if (detail.action === "end") held.current = 0;
      else held.current = Math.min(1, Math.max(0, detail.value ?? 1));
    };
    window.addEventListener(EFFECT_EVENT, listener);
    return () => window.removeEventListener(EFFECT_EVENT, listener);
  }, []);

  useFrame((_, delta) => {
    const current = lens.current;
    if (!animated(state)) {
      current.x = 0.5;
      current.y = 0.5;
      current.strength = 0;
      return;
    }
    const step = Math.min(Math.max(delta, 0), 0.05);
    const k = 1 - Math.exp(-8 * step);
    const liquid = effectBus.signals.liquid;
    // Manager pointer y is screen-down; uv y is up.
    const targetX = 0.5 + liquid.x * 0.5;
    const targetY = 0.5 - liquid.y * 0.5;
    current.x += (targetX - current.x) * k;
    current.y += (targetY - current.y) * k;
    current.strength = Math.min(1, liquid.strength * 0.55 + held.current * 0.65);
  });

  return lens;
}
