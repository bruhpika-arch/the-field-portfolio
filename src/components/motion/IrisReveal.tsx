"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { gsap } from "gsap";
import { useFrame } from "@react-three/fiber";
import { useField } from "@/components/field-provider";
import { animated } from "./animation-guard";

const DEG = Math.PI / 180;
const BLADE_COUNT = 6;
const SETTLE_MS = 420;

export interface IrisRevealState {
  /** 0 = blades closed over the text, 1 = fully open. */
  value: number;
}

/** Six blade angles derived from the Aperture's six-blade optical layer. */
export const irisBladeAngles = (progress: number): number[] =>
  Array.from({ length: BLADE_COUNT }, (_, index) =>
    (index / BLADE_COUNT) * Math.PI * 2 + Math.PI / 2 + (1 - progress) * 8 * DEG,
  );

/**
 * CSS clip-path for one blade of the six-blade iris. The full string stays in
 * the DOM from first paint; this mask only hides/reveals the painted block.
 * The interface agent may import this for the DOM half of FX-08; the scene
 * never writes DOM properties itself.
 */
export const irisClipPolygon = (index: number, progress: number): string => {
  const angle = (index / BLADE_COUNT) * Math.PI * 2;
  const reach = 50 + 50 * Math.min(1, Math.max(0, progress));
  const point = (radius: number, offset: number) =>
    `${(50 + Math.cos(angle + offset) * radius).toFixed(2)}% ${(
      50 + Math.sin(angle + offset) * radius
    ).toFixed(2)}%`;
  return `polygon(${point(reach, -0.42)}, ${point(reach, 0.42)}, ${point(2, 0.42)}, ${point(2, -0.42)})`;
};

/**
 * FX-08 scene-side iris sweep. A phase settle or an advisory `clip` trigger
 * opens the six blades over 420 ms `power2.out`. Reduced/OFF apply the final
 * open state synchronously and never start a timeline.
 */
export function useIrisReveal(): MutableRefObject<IrisRevealState> {
  const { state, motionBus, effectBus } = useField();
  const iris = useRef<IrisRevealState>({ value: 1 });
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const lastClip = useRef(0);
  const lastPhase = useRef(motionBus.signals.phase);

  useEffect(
    () => () => {
      timeline.current?.kill();
    },
    [],
  );

  useFrame(() => {
    const live = animated(state);
    if (!live) {
      timeline.current?.kill();
      iris.current.value = 1;
      lastClip.current = effectBus.signals.clip;
      lastPhase.current = motionBus.signals.phase;
      return;
    }

    const settle = (triggered: boolean) => {
      if (!triggered) return;
      timeline.current?.kill();
      iris.current.value = 0;
      timeline.current = gsap.timeline().to(iris.current, {
        value: 1,
        duration: SETTLE_MS / 1000,
        ease: "power2.out",
      });
    };

    const clip = effectBus.signals.clip;
    settle(clip > 0.5 && lastClip.current <= 0.5);
    lastClip.current = clip;

    const phase = motionBus.signals.phase;
    settle(phase !== lastPhase.current);
    lastPhase.current = phase;
  });

  return iris;
}
