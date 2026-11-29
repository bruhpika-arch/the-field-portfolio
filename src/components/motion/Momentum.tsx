"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { useField } from "@/components/field-provider";
import { animated } from "./animation-guard";
import {
  dispatchEffect,
  EFFECT_EVENT,
  type EffectEventDetail,
} from "./effects-gate";

const MAX_SPEED = 60; // deg/s, hard clamp
const MAX_TRAVEL = 35; // deg from the committed rest orientation
const DISINTEGRATE_AT = 45; // deg/s momentum threshold for FX-04
const DEG = Math.PI / 180;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

type CaptureTarget = {
  setPointerCapture(id: number): void;
  releasePointerCapture(id: number): void;
};

/**
 * FX-03 — drag/flick the Aperture (or a research object) about its vertical
 * axis. Impulse is clamped to <=60 deg/s, decays with k = 1 - exp(-3.2·dt),
 * then a single GSAP tween returns to rest in <=900 ms. Travel is <=35 deg.
 * DOM buttons own the accessible equivalent and dispatch `field:v3-effect`;
 * this component only writes its own group rotation (no competing property).
 */
export function Momentum({ children }: { children: ReactNode }) {
  const { state } = useField();
  const invalidate = useThree((s) => s.invalidate);
  const group = useRef<THREE.Group>(null);
  const angle = useRef(0);
  const impulse = useRef(0);
  const dragging = useRef(false);
  const returning = useRef(false);
  const lastX = useRef(0);
  const lastTime = useRef(0);
  const returnTween = useRef<gsap.core.Tween | null>(null);
  const dissolveEnd = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Our own drag dispatches advisory events; the window listener must not
  // interpret them as DOM dock commands (that used to start a return tween
  // mid-drag and leave a residual rotation at rest).
  const emitting = useRef(false);
  const emit = (action: "start" | "end", value?: number) => {
    emitting.current = true;
    dispatchEffect("momentum", action, value);
    emitting.current = false;
  };

  // GSAP tweens a holder object, not a primitive. Defined separately so both
  // the pointer path and the DOM path share exactly one return behaviour.
  const holder = useRef({ value: 0 });
  const startReturn = () => {
    returning.current = true;
    // The impulse is handed to GSAP exactly once; never let it decay again
    // after the return completes (that caused a second, late rotation).
    impulse.current = 0;
    returnTween.current?.kill();
    holder.current.value = angle.current;
    returnTween.current = gsap.to(holder.current, {
      value: 0,
      duration: animated(state) ? 0.72 : 0,
      delay: animated(state) ? 0.18 : 0,
      ease: "power2.inOut",
      overwrite: "auto",
      onUpdate: invalidate,
      onComplete: () => {
        returning.current = false;
        angle.current = 0;
        invalidate();
      },
    });
  };

  useEffect(
    () => () => {
      returnTween.current?.kill();
      if (dissolveEnd.current) clearTimeout(dissolveEnd.current);
    },
    [],
  );

  // The DOM mirror (ROTATE -15 / +15 / REST) is advisory; reduced/OFF apply
  // the rest state synchronously with no inertia and no GSAP timeline.
  useEffect(() => {
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<EffectEventDetail>).detail;
      if (!detail || detail.id !== "momentum" || emitting.current) return;
      if (detail.action === "end") {
        if (!dragging.current && !returning.current) startReturn();
        return;
      }
      if (detail.action !== "start") return;
      if (!animated(state)) {
        angle.current = 0;
        holder.current.value = 0;
        impulse.current = 0;
        invalidate();
        return;
      }
      returnTween.current?.kill();
      returning.current = false;
      angle.current = clamp(detail.value ?? 0, -15, 15);
      startReturn();
    };
    window.addEventListener(EFFECT_EVENT, listener);
    return () => window.removeEventListener(EFFECT_EVENT, listener);
    // startReturn closes over `state`; re-binding on setting changes is cheap.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.motion, state.motionOff, invalidate]);

  useFrame((_, delta) => {
    const groupRef = group.current;
    if (!groupRef) return;
    const step = Math.min(Math.max(delta, 0), 0.05);

    if (!dragging.current && !returning.current && Math.abs(impulse.current) > 0.01) {
      // k = 1 - exp(-3.2·dt); the impulse never exceeds 60 deg/s.
      const k = 1 - Math.exp(-3.2 * step);
      impulse.current -= impulse.current * k;
      angle.current = clamp(angle.current + impulse.current * step, -MAX_TRAVEL, MAX_TRAVEL);
      if (Math.abs(impulse.current) < 0.05) {
        impulse.current = 0;
        startReturn();
      }
    }
    if (returning.current) angle.current = holder.current.value;
    groupRef.rotation.y = angle.current * DEG;
  });

  const release = (event: ThreeEvent<PointerEvent>) => {
    if (!dragging.current) return;
    dragging.current = false;
    const target = event.target as unknown as CaptureTarget | null;
    target?.releasePointerCapture?.(event.pointerId);
    if (Math.abs(impulse.current) >= DISINTEGRATE_AT) {
      dispatchEffect("disintegration", "start", Math.min(1, Math.abs(impulse.current) / 60));
      // The FX-04 beat is 1.3 s; always close it with a paired advisory end so
      // no hero stays active and the reassembled frame has no residual.
      if (dissolveEnd.current) clearTimeout(dissolveEnd.current);
      dissolveEnd.current = setTimeout(() => {
        dispatchEffect("disintegration", "end");
        dissolveEnd.current = null;
      }, 1700);
    }
    emit("end");
    startReturn();
  };

  const onPointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (!animated(state)) return;
    event.stopPropagation();
    const target = event.target as unknown as CaptureTarget | null;
    target?.setPointerCapture?.(event.pointerId);
    returnTween.current?.kill();
    returning.current = false;
    dragging.current = true;
    impulse.current = 0;
    lastX.current = event.clientX;
    lastTime.current = performance.now();
    emit("start");
    invalidate();
  };

  const onPointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (!dragging.current) return;
    event.stopPropagation();
    const now = performance.now();
    const dt = Math.max(8, now - lastTime.current) / 1000;
    const deltaDeg = clamp((event.clientX - lastX.current) * 0.22, -MAX_TRAVEL, MAX_TRAVEL);
    impulse.current = clamp(deltaDeg / dt, -MAX_SPEED, MAX_SPEED);
    angle.current = clamp(angle.current + deltaDeg, -MAX_TRAVEL, MAX_TRAVEL);
    lastX.current = event.clientX;
    lastTime.current = now;
    invalidate();
  };

  return (
    <group
      ref={group}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {children}
    </group>
  );
}
