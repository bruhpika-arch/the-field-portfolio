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
      // Advisory gate ends carry no value and must never commit the arrival
      // mid-construction; only the swarm's own explicit completion (value 1)
      // settles it. Replay starts progress over without touching arrival.
      if (detail.action === "end") {
        if (detail.value !== undefined && detail.value >= 1) {
          effectBus.setSwarmProgress(1);
          skipArrival();
        }
        return;
      }
      effectBus.setSwarmProgress(detail.value ?? 0);
    };
    window.addEventListener(EFFECT_EVENT, listener);
    return () => window.removeEventListener(EFFECT_EVENT, listener);
  }, [effectBus, skipArrival]);

  return null;
}
