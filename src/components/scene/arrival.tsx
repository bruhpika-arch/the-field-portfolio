"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { gsap } from "gsap";
import { useThree } from "@react-three/fiber";
import { useField } from "@/components/field-provider";
import { FIELD_PATH, SWARM_ARRIVAL_GATE } from "@/lib/swarm-shared";

/**
 * One GSAP timeline owns the arrival *progress values*. Object3D properties
 * and uniforms are applied from these values by useFrame only, so GSAP and
 * useFrame never write the same property in the same phase. At handoff the
 * timeline is killed and the values are final; the ambient delta-time loop
 * then owns the gimbal oscillations exclusively (MOTION_DIRECTION §4).
 */

export interface ArrivalValues {
  truss: number;
  gimbalA: number;
  gimbalB: number;
  gimbalC: number;
  core: number;
  probe: number;
  iris: number;
  contour: number;
  planes: number;
  tap1: number;
  tap2: number;
  tick: number;
  glow: number;
  beatSweep: number;
  sweep: number;
  camZ: number;
  camTx: number;
  camTy: number;
  done: number;
}

const INITIAL: ArrivalValues = {
  truss: 0.08,
  gimbalA: 0,
  gimbalB: 0,
  gimbalC: 0,
  core: 0.9,
  probe: 0.08,
  iris: 0,
  contour: 0,
  planes: 0,
  tap1: 0,
  tap2: 0,
  tick: 0,
  glow: 0,
  beatSweep: -1,
  sweep: 0,
  camZ: 8.4,
  camTx: -0.1,
  camTy: 0.1,
  done: 0,
};

export const FINAL: ArrivalValues = {
  truss: 1,
  gimbalA: 1,
  gimbalB: 1,
  gimbalC: 1,
  core: 1,
  probe: 1,
  iris: 1,
  contour: 1,
  planes: 1,
  tap1: 0,
  tap2: 0,
  tick: 1,
  glow: 0,
  beatSweep: -1,
  sweep: 1,
  camZ: 7.2,
  camTx: 0.18,
  camTy: 0,
  done: 1,
};

interface ArrivalContextValue {
  /** Ref object so frame callbacks can read latest values without re-render. */
  valuesRef: RefObject<ArrivalValues>;
  /** True only while the opening timeline is actually playing. */
  playing: boolean;
}

const ArrivalContext = createContext<ArrivalContextValue | null>(null);

export function useArrival(): ArrivalContextValue {
  const ctx = useContext(ArrivalContext);
  if (!ctx) throw new Error("useArrival must be used inside <ArrivalProvider>");
  return ctx;
}

export function ArrivalProvider({ children }: { children: ReactNode }) {
  const { state, setCalibrationDone, effectBus } = useField();
  const invalidate = useThree((s) => s.invalidate);
  // Only the initial load of the home field gets an arrival; deep links boot
  // directly at their final composition.
  const [homeLoad] = useState(
    () =>
      typeof window !== "undefined" && window.location.pathname === FIELD_PATH,
  );
  const [shouldArrive] = useState(
    () => homeLoad && state.motion === "full" && !state.motionOff && !state.calibrationDone,
  );
  const values = useRef<ArrivalValues>(
    shouldArrive ? { ...INITIAL } : { ...FINAL },
  );
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const handoff = useRef(!shouldArrive);

  useEffect(() => {
    if (!shouldArrive || state.motion === "reduced" || state.calibrationDone) {
      Object.assign(values.current, FINAL);
      return;
    }

    const v = values.current;
    const tl = gsap.timeline({ paused: true });
    timeline.current = tl;

    // 0.20–1.10 apparatus assembly: truss -> gimbals -> core -> probe -> iris.
    tl.to(v, { truss: 1, duration: 0.62, ease: "power2.out" }, 0.2)
      .to(v, { gimbalA: 1, duration: 0.4, ease: "power2.out" }, 0.52)
      .to(v, { gimbalB: 1, duration: 0.4, ease: "power2.out" }, 0.61)
      .to(v, { gimbalC: 1, duration: 0.4, ease: "power2.out" }, 0.7)
      .to(v, { core: 1, duration: 0.35, ease: "power2.out" }, 0.78)
      .to(v, { probe: 1, duration: 0.38, ease: "power2.out" }, 0.92)
      .to(v, { iris: 1, duration: 0.3, ease: "power2.out" }, 1.05)
      .to(v, { contour: 1, planes: 1, duration: 0.35, ease: "none" }, 1.2)

      // 1.00–2.80 camera establishing: one reversible shot, z 8.4 -> 7.2.
      .to(
        v,
        {
          camZ: FINAL.camZ,
          camTx: FINAL.camTx,
          camTy: FINAL.camTy,
          duration: 1.6,
          ease: "power2.inOut",
        },
        1.0,
      )

      // 1.60 / 2.20 / 2.80 calibration beats: two probe taps, three 5°
      // tick indices and one travelling light. Beats are separated by
      // ≥300 ms of silence and never overlap more than two at a time.
      .to(v, { tap1: 1, duration: 0.07 }, 1.6)
      .to(v, { tap1: 0, duration: 0.07 }, 1.67)
      .to(v, { tick: 1 / 3, duration: 0.12 }, 1.6)
      .to(v, { tap2: 1, duration: 0.07 }, 2.2)
      .to(v, { tap2: 0, duration: 0.07 }, 2.27)
      .to(v, { tick: 2 / 3, duration: 0.12 }, 2.2)
      .to(v, { glow: 1, duration: 0.28 }, 2.8)
      .to(v, { glow: 0, duration: 0.62 }, 3.08)
      .to(v, { tick: 1, duration: 0.12 }, 2.8)
      .set(v, { beatSweep: -0.05 }, 2.8)
      .to(v, { beatSweep: 1, duration: 0.9, ease: "none" }, 2.8)
      .set(v, { beatSweep: -1 }, 3.75)

      // Camera lean-in pulse on the final lock, returning to FINAL offsets
      // (CameraRig remains the sole camera writer; scalars only).
      .to(v, { camTx: FINAL.camTx + 0.05, duration: 0.25, ease: "power1.out" }, 2.6)
      .to(v, { camTx: FINAL.camTx, duration: 0.45, ease: "power2.inOut" }, 2.85)

      // 2.60–3.40 field boot: one optical sweep, then handoff.
      .to(v, { sweep: 1, duration: 0.4, ease: "power1.inOut" }, 2.6)
      .call(() => {
        handoff.current = true;
        setCalibrationDone(true);
      }, [], 3.4)
      .set(v, { done: 1 }, 3.4);

    tl.eventCallback("onUpdate", invalidate);

    // Shared timeline (Swarm Construction): the swarm is the master clock.
    // Play only when its progress crosses the Engineer act, or immediately
    // when the swarm already settled (repeat visit sets progress 1), so the
    // instrument forms as the Engineer connects.
    // Skipping either system jumps this timeline to FINAL via the watcher.
    let poll: number | undefined;
    if (effectBus.signals.swarm >= SWARM_ARRIVAL_GATE) {
      tl.play(0);
    } else {
      poll = window.setInterval(() => {
        if (effectBus.signals.swarm >= SWARM_ARRIVAL_GATE) {
          if (poll) window.clearInterval(poll);
          tl.play(0);
        }
      }, 120);
    }
    return () => {
      if (poll) window.clearInterval(poll);
      tl.kill();
      if (timeline.current === tl) timeline.current = null;
    };
    // The timeline is created exactly once; preference flips are handled by
    // the watchers below, which jump it to its final state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // SKIP/Enter/Escape in the DOM (or any direct skipArrival call) flips the
  // shared flag; reduced motion and deep links jump to the same final state.
  useEffect(() => {
    if (!state.calibrationDone || handoff.current) return;
    timeline.current?.progress(1);
    Object.assign(values.current, FINAL);
  }, [state.calibrationDone]);

  useEffect(() => {
    if (state.motion !== "reduced") return;
    handoff.current = true;
    timeline.current?.progress(1);
    Object.assign(values.current, FINAL);
  }, [state.motion]);

  return (
    <ArrivalContext.Provider value={{ valuesRef: values, playing: shouldArrive }}>
      {children}
    </ArrivalContext.Provider>
  );
}
