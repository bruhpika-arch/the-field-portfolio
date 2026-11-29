"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type MutableRefObject,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { createEffectBus, type EffectBus } from "@/lib/effect-bus";
import { tokens } from "@/lib/tokens";
import type { V3EffectId } from "@/types";
import {
  createEffectsGate,
  EFFECT_EVENT,
  type EffectEventDetail,
  type EffectsGate,
} from "../effects-gate";

/** Exactly the contract shape owned by the 3D agent. */
export interface LabPreviewProps {
  active: boolean;
  reduced: boolean;
}

interface LabContextValue {
  active: boolean;
  reduced: boolean;
}

const LabContext = createContext<LabContextValue>({ active: true, reduced: false });

export function LabProvider({
  active,
  reduced,
  children,
}: LabPreviewProps & { children: ReactNode }) {
  const value = useMemo(() => ({ active, reduced }), [active, reduced]);
  return <LabContext.Provider value={value}>{children}</LabContext.Provider>;
}

export function useLab(): LabContextValue {
  return useContext(LabContext);
}

/** One coordinated invalidation source; absent when the preview is static. */
function LabTicker({ running }: { running: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = 0;
      if (now - last >= 30) {
        last = now;
        invalidate();
      }
      if (!document.hidden) raf = requestAnimationFrame(tick);
    };
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [running, invalidate]);
  return null;
}

/** A self-contained isolated canvas stage. No production bus is touched. */
export function LabStage({
  active,
  reduced,
  children,
  camera = [0, 0, 5.2],
}: LabPreviewProps & { children?: ReactNode; camera?: [number, number, number] }) {
  return (
    <LabProvider active={active} reduced={reduced}>
      <Canvas
        frameloop="demand"
        dpr={[1, 1.5]}
        camera={{ position: camera, fov: 38, near: 0.1, far: 60 }}
        gl={{ antialias: false, alpha: false, powerPreference: "low-power" }}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      >
        <color attach="background" args={[tokens.void]} />
        <ambientLight intensity={0.5} color={tokens.frost} />
        <directionalLight position={[-3, 5, 6]} intensity={1.4} color={tokens.frost} />
        <directionalLight position={[4, 1, 2]} intensity={0.4} color={tokens.graphite} />
        <LabTicker running={active && !reduced} />
        {children}
      </Canvas>
    </LabProvider>
  );
}

export interface LabEngine {
  /** Seconds since the last start/replay (frozen in reduced/paused mode). */
  time: MutableRefObject<number>;
  /** Incremented on every start/replay so engines can reset their beat. */
  run: MutableRefObject<number>;
  active: boolean;
  reduced: boolean;
  bus: EffectBus;
  gate: EffectsGate;
}

/**
 * Per-preview local fixtures: a private effect bus + gate, driven only by
 * advisory `field:v3-effect` events from the lab controls. The engine clock is
 * advanced here exactly once per rendered frame; never React state.
 */
export function useLabEngine(id: V3EffectId): LabEngine {
  const { active, reduced } = useLab();
  const bus = useMemo(() => createEffectBus(), []);
  const gate = useMemo(() => createEffectsGate(bus), [bus]);
  const time = useRef(0);
  const run = useRef(0);

  useEffect(() => gate.attach(), [gate]);

  useEffect(() => {
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<EffectEventDetail>).detail;
      if (!detail || detail.id !== id) return;
      if (detail.action === "start" || detail.action === "replay") {
        time.current = 0;
        run.current += 1;
      }
    };
    window.addEventListener(EFFECT_EVENT, listener);
    return () => window.removeEventListener(EFFECT_EVENT, listener);
  }, [id]);

  useFrame((_, delta) => {
    if (!active || reduced) return;
    time.current += Math.min(Math.max(delta, 0), 0.05);
    bus.advance(Math.min(Math.max(delta, 0), 0.05));
  });

  return { time, run, active, reduced, bus, gate };
}

/** Thin partial arc used by several prototypes. Cold Alloy linework only. */
export function arcGeometry(
  radius: number,
  startDeg: number,
  endDeg: number,
  segments = 48,
): THREE.BufferGeometry {
  const positions: number[] = [];
  for (let i = 0; i < segments; i += 1) {
    const a = ((startDeg + ((endDeg - startDeg) * i) / segments) * Math.PI) / 180;
    const b = ((startDeg + ((endDeg - startDeg) * (i + 1)) / segments) * Math.PI) / 180;
    positions.push(
      Math.cos(a) * radius, Math.sin(a) * radius, 0,
      Math.cos(b) * radius, Math.sin(b) * radius, 0,
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

/** Disposes local geometry/materials on unmount (StrictMode-safe via timeout). */
export function useLabDispose(...items: Array<THREE.Material | THREE.BufferGeometry>) {
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      const list = items;
      setTimeout(() => {
        if (!alive.current) list.forEach((item) => item.dispose());
      }, 0);
    };
    // Engines create their resources once with useMemo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
