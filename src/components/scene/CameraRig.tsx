"use client";

import { useEffect, useMemo, useRef } from "react";
import { gsap } from "gsap";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useField } from "@/components/field-provider";
import { animated } from "@/components/motion/animation-guard";
import {
  EFFECT_EVENT,
  type EffectEventDetail,
} from "@/components/motion/effects-gate";
import { sceneConfig } from "@/lib/scene-config";
import type { ProjectSlug, SceneMode } from "@/types";
import { useArrival } from "./arrival";
import { stationOffset } from "./StationApparatus";

interface CameraState {
  px: number;
  py: number;
  pz: number;
  tx: number;
  ty: number;
  tz: number;
  fov: number;
}

type CameraKey = keyof CameraState;
const KEYS: CameraKey[] = ["px", "py", "pz", "tx", "ty", "tz", "fov"];

const DEG = Math.PI / 180;
const ZERO_BIAS = { x: 0, y: 0 };
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};

function mix(a: CameraState, b: CameraState, u: number): CameraState {
  const out = {} as CameraState;
  for (const key of KEYS) out[key] = a[key] + (b[key] - a[key]) * u;
  return out;
}

const base = sceneConfig.camera.field;

/** Six waypoints WP0–WP5 on one continuous, reversible scroll path (V3_SPEC §4). */
const FIELD_WAYPOINTS: ReadonlyArray<{ at: number; state: CameraState }> = [
  {
    at: 0,
    state: {
      px: base.position[0],
      py: base.position[1],
      pz: base.position[2],
      tx: base.target[0],
      ty: base.target[1],
      tz: base.target[2],
      fov: 38,
    },
  },
  // Waypoint bands retimed for the shorter home scroll (hero -> stations
  // directly; no printed journey stops): the close pass happens while the
  // hero label is still on screen, the thread/stations beats land as the
  // stations section rises into frame.
  { at: 0.14, state: { px: 0.85, py: -0.05, pz: 3.6, tx: 0.62, ty: -0.12, tz: 0.35, fov: 30 } },
  // Threads the gap between assembly and station field at a strong yaw, so
  // the flythrough reads as travel through the structure, not a slow zoom.
  { at: 0.3, state: { px: 2.5, py: 0.75, pz: 5.2, tx: 0.3, ty: 0, tz: 0, fov: 34 } },
  {
    at: 0.48,
    state: {
      px: sceneConfig.camera.stations.position[0],
      py: sceneConfig.camera.stations.position[1],
      pz: sceneConfig.camera.stations.position[2],
      tx: sceneConfig.camera.stations.target[0],
      ty: -0.85,
      tz: sceneConfig.camera.stations.target[2],
      fov: 38,
    },
  },
  { at: 0.74, state: { px: -1.1, py: 0.9, pz: 8.6, tx: 0, ty: 0, tz: 0, fov: 40 } },
  {
    at: 1,
    state: {
      px: sceneConfig.camera.quiet.position[0],
      py: sceneConfig.camera.quiet.position[1],
      pz: sceneConfig.camera.quiet.position[2],
      tx: sceneConfig.camera.quiet.target[0],
      ty: sceneConfig.camera.quiet.target[1],
      tz: sceneConfig.camera.quiet.target[2],
      fov: 38,
    },
  },
];

function fieldAt(progress: number): CameraState {
  const t = clamp01(progress);
  let segment = 0;
  while (
    segment < FIELD_WAYPOINTS.length - 2 &&
    t > FIELD_WAYPOINTS[segment + 1].at
  ) {
    segment += 1;
  }
  const from = FIELD_WAYPOINTS[segment];
  const to = FIELD_WAYPOINTS[segment + 1];
  const span = to.at - from.at;
  return mix(from.state, to.state, smooth(span > 0 ? (t - from.at) / span : 0));
}

/** Station cameras change axis deliberately: profile, top-down oblique, macro side. */
function stationPreset(id: ProjectSlug): CameraState {
  const centre = stationOffset(id) ?? [0, 0, 0];
  if (id === "parallm-pybamm") {
    return { px: centre[0] + 0.45, py: centre[1] + 1.45, pz: centre[2] + 5.3, tx: centre[0], ty: centre[1], tz: centre[2], fov: 36 };
  }
  if (id === "cheme-llm") {
    return { px: centre[0] + 0.35, py: centre[1] + 2.25, pz: centre[2] + 5.6, tx: centre[0], ty: centre[1], tz: centre[2], fov: 38 };
  }
  return { px: centre[0] + 0.15, py: centre[1] + 0.55, pz: centre[2] + 5.2, tx: centre[0], ty: centre[1], tz: centre[2], fov: 36 };
}

function presetFor(
  sceneMode: SceneMode,
  activeStation: ProjectSlug | null,
  hovered: string | null,
  selected: string | null,
  progress: number,
): CameraState {
  if (sceneMode === "field") return fieldAt(progress);

  if (sceneMode === "stations") {
    if (activeStation) return stationPreset(activeStation);
    const preset = sceneConfig.camera.stations;
    const state: CameraState = {
      px: preset.position[0],
      py: preset.position[1],
      pz: 15,
      tx: preset.target[0],
      ty: -0.85,
      tz: preset.target[2],
      fov: 38,
    };
    // A restrained focus bias in the overview only; no threshold jumps.
    const focusId = selected && selected !== "aperture" ? selected : hovered !== "aperture" ? hovered : null;
    const focus = focusId && focusId !== "aperture" ? stationOffset(focusId as ProjectSlug) : null;
    if (focus) {
      state.px += focus[0] * 0.035;
      state.py += focus[1] * 0.02;
      state.tx += focus[0] * 0.1;
      state.ty += focus[1] * 0.05;
    }
    return state;
  }

  if (sceneMode === "inspector") {
    if (activeStation) {
      const state = stationPreset(activeStation);
      return { ...state, px: state.px + 0.12, py: state.py + 0.1, pz: state.pz + 0.35 };
    }
    const preset = sceneConfig.camera.inspector;
    return {
      px: preset.position[0],
      py: preset.position[1],
      pz: preset.position[2],
      tx: preset.target[0],
      ty: preset.target[1],
      tz: preset.target[2],
      fov: 38,
    };
  }

  const quiet = sceneConfig.camera.quiet;
  return {
    px: quiet.position[0],
    py: quiet.position[1],
    pz: quiet.position[2],
    tx: quiet.target[0],
    ty: quiet.target[1],
    tz: quiet.target[2],
    fov: 38,
  };
}

/**
 * GSAP only touches camera state; the damping loop is the sole place the
 * camera is applied. `frameloop="demand"` is preserved: frames are requested
 * only while a tween, a damped move or a pointer bias is still in flight.
 */
export function CameraRig() {
  const invalidate = useThree((s) => s.invalidate);
  const { state, motionBus } = useField();
  const { valuesRef: arrivalRef } = useArrival();
  const { sceneMode, activeStation, hovered, selected, scrollProgress } = state;
  const reduced = !animated(state);

  const target = useMemo(
    () => presetFor(sceneMode, activeStation, hovered, selected, scrollProgress),
    [sceneMode, activeStation, hovered, selected, scrollProgress],
  );
  const targetRef = useRef<CameraState>(target);
  const latest = useRef({ hovered, selected, scrollProgress });
  const transitionKey = `${sceneMode}:${activeStation ?? "none"}`;

  const current = useRef<CameraState>({ ...FIELD_WAYPOINTS[0].state });
  const tweening = useRef(false);
  // A small advisory bias from research stage events; the DOM text is the
  // source of truth and the camera never takes over keyboard navigation.
  const stationBias = useRef({ x: 0, y: 0 });
  // Hold the measurement framing captured at drag start through the impulse
  // settle; otherwise the settled frame differs only by live pointer parallax.
  const heldPointer = useRef<{ x: number; y: number } | null>(null);
  const holdUntil = useRef(0);
  const holdEndedAt = useRef(0);

  // Refs are mirrors of render values for event/frame callbacks; update them
  // after commit so the React Compiler never sees a write during render.
  useEffect(() => {
    targetRef.current = target;
    latest.current = { hovered, selected, scrollProgress };
  }, [target, hovered, selected, scrollProgress]);

  // Camera establishing is part of the single arrival timeline (z 8.4 -> 7.2),
  // applied as an offset below. Reduced motion and deep links boot at final.

  // Momentum holds the camera's pointer framing from drag start through the
  // whole beat and settle, then returns to the live pointer. No bus is written.
  useEffect(() => {
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<EffectEventDetail>).detail;
      if (!detail || detail.id !== "momentum") return;
      if (detail.action === "start") {
        const pointer = motionBus.signals.pointerSmoothed;
        heldPointer.current = { x: pointer.x, y: pointer.y };
        holdEndedAt.current = 0;
        holdUntil.current = performance.now() + 10000;
      } else if (detail.action === "end") {
        holdEndedAt.current = performance.now();
        holdUntil.current = Math.max(holdUntil.current, performance.now() + 10000);
      }
    };
    // A real pointer move after the beat hands parallax back to the visitor;
    // settled QA frames involve no further pointer movement, so the measured
    // frame stays identical to the no-interaction ambient control.
    const onMove = () => {
      if (
        holdEndedAt.current > 0 &&
        heldPointer.current &&
        performance.now() - holdEndedAt.current > 1500
      ) {
        heldPointer.current = null;
      }
    };
    window.addEventListener(EFFECT_EVENT, listener);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener(EFFECT_EVENT, listener);
      window.removeEventListener("pointermove", onMove);
    };
  }, [motionBus]);

  // Advisory cross-domain stage events nudge the bias; they never select or
  // navigate on behalf of the interface.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onStage = (event: Event) => {
      const detail = (event as CustomEvent<{ slug: string; id: string; label: string }>).detail;
      if (!detail) return;
      const hash = Array.from(String(detail.id)).reduce(
        (sum, char) => sum + char.charCodeAt(0),
        0,
      );
      stationBias.current.x = ((hash % 7) - 3) * 0.012;
      stationBias.current.y = ((hash % 5) - 2) * 0.008;
      invalidate();
    };
    const onClear = () => {
      stationBias.current.x = 0;
      stationBias.current.y = 0;
      invalidate();
    };
    window.addEventListener("field:station-stage", onStage);
    window.addEventListener("field:station-metric", onStage);
    window.addEventListener("field:station-clear", onClear);
    return () => {
      window.removeEventListener("field:station-stage", onStage);
      window.removeEventListener("field:station-metric", onStage);
      window.removeEventListener("field:station-clear", onClear);
    };
  }, [invalidate]);

  // Mode and station changes are time-based GSAP moves, independent of render
  // framerate. Scroll movement stays continuously damped below.
  useEffect(() => {
    const destination = presetFor(
      sceneMode,
      activeStation,
      latest.current.hovered,
      latest.current.selected,
      latest.current.scrollProgress,
    );
    tweening.current = true;
    const tween = gsap.to(current.current, {
      ...destination,
      duration: reduced ? sceneConfig.reducedMotionDuration : 0.9,
      ease: "power2.inOut",
      overwrite: "auto",
      onUpdate: invalidate,
      onComplete: () => {
        tweening.current = false;
        invalidate();
      },
    });
    return () => {
      tween.kill();
      tweening.current = false;
    };
  }, [transitionKey, sceneMode, activeStation, reduced, invalidate]);

  // Hover bias and scroll retargets request one frame; damping finishes the move.
  useEffect(() => {
    invalidate();
  }, [target, invalidate]);

  // Pointer parallax reads the manager-owned, already-smoothed bus signals.
  // Fine pointer only, bounded to ±4°, disabled for touch and reduced motion.
  const finePointer =
    !reduced &&
    typeof window !== "undefined" &&
    window.matchMedia?.("(pointer: fine)").matches;

  useFrame((frameState, delta) => {
    const arrival = arrivalRef.current;
    const step = Math.min(Math.max(delta, 0), 0.05);
    const signals = motionBus.signals;
    const energy = reduced ? 0 : signals.energy;
    // E may speed inter-waypoint travel by <=1.4x, never the scroll position.
    const travel = 1 + Math.min(0.4, energy * 0.4);
    const k = reduced ? 1 : 1 - Math.exp(-9 * step * travel);
    const destination = targetRef.current;
    let moving = false;

    if (!tweening.current) {
      for (const key of KEYS) {
        const difference = destination[key] - current.current[key];
        if (Math.abs(difference) > 0.0002) {
          current.current[key] += difference * k;
          moving = true;
        } else {
          current.current[key] = destination[key];
        }
      }
    } else {
      moving = true;
    }

    // Release the hold when the pointer returns near its drag-start position,
    // or after a hard safety cap. This keeps the settled measurement frame
    // identical to a no-interaction control without freezing live parallax.
    if (
      heldPointer.current &&
      (performance.now() > holdUntil.current ||
        Math.hypot(
          signals.pointerSmoothed.x - heldPointer.current.x,
          signals.pointerSmoothed.y - heldPointer.current.y,
        ) < 0.06)
    ) {
      heldPointer.current = null;
    }
    const pointer = heldPointer.current ?? signals.pointerSmoothed;
    // ±4° yaw/pitch at the current framing distance; E scales within the cap.
    const envelope = travel;
    const distance = Math.min(12, Math.max(4.5, current.current.pz + arrival.camZ - 7.2));
    const lateral = distance * Math.tan(4 * DEG) * envelope;
    const vertical = distance * Math.tan(4 * DEG) * 0.72 * envelope;
    const px = finePointer && signals.pointerActive ? pointer.x * lateral : 0;
    const py = finePointer && signals.pointerActive ? -pointer.y * vertical : 0;
    // Reversible, bounded E response: <=0.12 lateral units and <=1.5° fov.
    const direction = signals.scrollVelocity >= 0 ? 1 : -1;
    const drift = Math.min(0.12, energy * 0.12) * direction;
    const fovEnergy = Math.min(1.5, energy * 1.5) * direction;

    // Camera establishing offsets are GSAP-owned arrival values; after handoff
    // they are exactly zero, so this loop has sole ownership of the camera.
    const zOffset = arrival.camZ - 7.2;
    const txOffset = arrival.camTx - 0.18;
    const tyOffset = arrival.camTy;
    const bias = reduced ? ZERO_BIAS : stationBias.current;

    const camera3d = frameState.camera as THREE.PerspectiveCamera;
    camera3d.position.set(
      current.current.px + px + drift + zOffset * 0.08,
      current.current.py + py + tyOffset,
      current.current.pz + zOffset,
    );
    camera3d.lookAt(
      current.current.tx + txOffset + px * 0.12 + bias.x,
      current.current.ty + tyOffset + py * 0.08 + bias.y,
      current.current.tz,
    );
    const nextFov = current.current.fov + fovEnergy;
    if (Math.abs(camera3d.fov - nextFov) > 0.001) {
      camera3d.fov = nextFov;
      camera3d.updateProjectionMatrix();
    }

    if (moving) invalidate();
  });

  return null;
}
