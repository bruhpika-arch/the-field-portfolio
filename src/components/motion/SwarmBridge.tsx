"use client";

import { useEffect } from "react";
import { useField } from "@/components/field-provider";
import { EFFECT_EVENT, type EffectEventDetail } from "./effects-gate";

/**
 * FX-10 is interface-owned (proxy layer + SKIP). The scene's only job is to
 * expose the final state: it mirrors swarm progress into the shared bus and
 * commits arrival at F completion. No proxies, no cursor agents, no loop.
 * Reduced/OFF write the final value synchronously.
 */
export function SwarmBridge() {
  const { state, effectBus, skipArrival } = useField();

  useEffect(() => {
    if (!state.motionOff && state.motion === "reduced") {
      effectBus.setSwarmProgress(1);
      skipArrival();
    }
  }, [state.motion, state.motionOff, effectBus, skipArrival]);

  useEffect(() => {
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<EffectEventDetail>).detail;
      if (!detail || detail.id !== "swarm") return;
      const progress = detail.value ?? (detail.action === "end" ? 1 : 0);
      effectBus.setSwarmProgress(progress);
      if (detail.action === "end" && progress >= 1) skipArrival();
    };
    window.addEventListener(EFFECT_EVENT, listener);
    return () => window.removeEventListener(EFFECT_EVENT, listener);
  }, [effectBus, skipArrival]);

  return null;
}
