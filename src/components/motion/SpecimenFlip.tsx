"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type MutableRefObject,
  type ReactNode,
} from "react";
import { gsap } from "gsap";
import { useFrame, useThree } from "@react-three/fiber";
import { useField } from "@/components/field-provider";
import { animated } from "./animation-guard";
import { EFFECT_EVENT, type EffectEventDetail } from "./effects-gate";
import { boostScene } from "./scene-boost";

export interface SpecimenFlipState {
  /** 0..1 -> 0..180 degrees about the cell's long axis. */
  rotation: number;
  /** 0..1 -> documented plate separation in <=0.06 increments. */
  separation: number;
}

const FlipContext = createContext<MutableRefObject<SpecimenFlipState> | null>(null);

/** Read by the thermal cross-section only; returns null outside the wrapper. */
export function useSpecimenFlip(): MutableRefObject<SpecimenFlipState> | null {
  return useContext(FlipContext);
}

/**
 * FX-06 — dock control `VIEW / EXPLODE` (owned by research DOM) dispatches a
 * flip start with value 1 (explode) or 0 (collapse). The 8 mm slab rotates
 * 0→180° over 900 ms, then material plates separate along y over 500 ms.
 * Reverse uses the same timing. No numeric result or invented layer is drawn
 * in canvas; the illustrative-geometry caveat stays in DOM throughout.
 */
export function SpecimenFlip({ children }: { children: ReactNode }) {
  const { state } = useField();
  const invalidate = useThree((s) => s.invalidate);
  const flip = useRef<SpecimenFlipState>({ rotation: 0, separation: 0 });
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const target = useRef(0);

  useEffect(
    () => () => {
      timeline.current?.kill();
      boostScene(false);
    },
    [],
  );

  useEffect(() => {
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<EffectEventDetail>).detail;
      if (!detail || detail.id !== "flip" || detail.action !== "start") return;
      const next = detail.value === undefined ? target.current ? 0 : 1 : detail.value >= 0.5 ? 1 : 0;
      target.current = next;
      timeline.current?.kill();
      if (!animated(state)) {
        flip.current.rotation = 0;
        flip.current.separation = 0;
        boostScene(false);
        invalidate();
        return;
      }
      boostScene(true);
      if (next === 1) {
        timeline.current = gsap
          .timeline({
            onUpdate: invalidate,
            onComplete: () => boostScene(false),
          })
          .to(flip.current, { rotation: 1, duration: 0.9, ease: "power2.inOut" })
          .to(flip.current, { separation: 1, duration: 0.5, ease: "power2.out" });
      } else {
        timeline.current = gsap
          .timeline({
            onUpdate: invalidate,
            onComplete: () => boostScene(false),
          })
          .to(flip.current, { separation: 0, duration: 0.5, ease: "power2.in" })
          .to(flip.current, { rotation: 0, duration: 0.9, ease: "power2.inOut" });
      }
    };
    window.addEventListener(EFFECT_EVENT, listener);
    return () => window.removeEventListener(EFFECT_EVENT, listener);
  }, [state, invalidate]);

  // Reduced/OFF settle synchronously if the preference changes mid-flight.
  useFrame(() => {
    if (animated(state)) return;
    timeline.current?.kill();
    flip.current.rotation = 0;
    flip.current.separation = 0;
    boostScene(false);
  });

  return <FlipContext.Provider value={flip}>{children}</FlipContext.Provider>;
}
