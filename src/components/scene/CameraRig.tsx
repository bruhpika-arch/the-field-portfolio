"use client";

import { useEffect, useMemo, useRef } from "react";
import { gsap } from "gsap";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useField } from "@/components/field-provider";
import { sceneConfig } from "@/lib/scene-config";
import type { ProjectSlug, SceneMode } from "@/types";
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

/** Deliberate waypoints on one continuous, reversible scroll path. */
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
  { at: 0.5, state: { px: 0.62, py: 0.12, pz: 4.55, tx: 0.55, ty: -0.06, tz: 0.32, fov: 32 } },
  { at: 1, state: { px: -0.2, py: 0.38, pz: 8.25, tx: 0.05, ty: 0, tz: 0, fov: 40 } },
];

function fieldAt(progress: number): CameraState {
  const t = clamp01(progress);
  const right = t >= FIELD_WAYPOINTS[1].at;
  const from = FIELD_WAYPOINTS[right ? 1 : 0];
  const to = FIELD_WAYPOINTS[right ? 2 : 1];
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
  const gl = useThree((s) => s.gl);
  const { state } = useField();
  const { sceneMode, activeStation, hovered, selected, scrollProgress, motion } = state;
  const reduced = motion === "reduced";

  const target = useMemo(
    () => presetFor(sceneMode, activeStation, hovered, selected, scrollProgress),
    [sceneMode, activeStation, hovered, selected, scrollProgress],
  );
  const targetRef = useRef<CameraState>(target);
  const latest = useRef({ hovered, selected, scrollProgress });
  const transitionKey = `${sceneMode}:${activeStation ?? "none"}`;

  const current = useRef<CameraState>({ ...FIELD_WAYPOINTS[0].state });
  const tweening = useRef(false);
  const intro = useRef({ z: 0, tx: 0, ty: 0 });
  const rawPointer = useRef({ x: 0, y: 0 });
  const pointer = useRef({ x: 0, y: 0 });

  // Refs are mirrors of render values for event/frame callbacks; update them
  // after commit so the React Compiler never sees a write during render.
  useEffect(() => {
    targetRef.current = target;
    latest.current = { hovered, selected, scrollProgress };
  }, [target, hovered, selected, scrollProgress]);

  // One-shot establishing move. Reduced motion starts at the final framing.
  useEffect(() => {
    if (reduced) {
      intro.current.z = 0;
      intro.current.tx = 0;
      intro.current.ty = 0;
      invalidate();
      return;
    }
    intro.current.z = 1.2;
    intro.current.tx = -0.28;
    intro.current.ty = 0.1;
    const tween = gsap.to(intro.current, {
      z: 0,
      tx: 0,
      ty: 0,
      duration: 1.6,
      ease: "power2.inOut",
      overwrite: "auto",
      onUpdate: invalidate,
      onComplete: invalidate,
    });
    return () => {
      tween.kill();
    };
  }, [reduced, invalidate]);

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

  // Bounded fine-pointer parallax; disabled for touch and reduced motion.
  useEffect(() => {
    rawPointer.current.x = 0;
    rawPointer.current.y = 0;
    if (reduced || typeof window === "undefined" || !window.matchMedia?.("(pointer: fine)").matches) {
      invalidate();
      return;
    }
    const element = gl.domElement;
    const onMove = (event: PointerEvent) => {
      rawPointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      rawPointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
      invalidate();
    };
    element.addEventListener("pointermove", onMove, { passive: true });
    return () => element.removeEventListener("pointermove", onMove);
  }, [reduced, gl, invalidate]);

  useFrame((frameState, delta) => {
    const step = Math.min(Math.max(delta, 0), 0.05);
    const k = reduced ? 1 : 1 - Math.exp(-9 * step);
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

    const pk = reduced ? 1 : 1 - Math.exp(-6 * step);
    pointer.current.x += (rawPointer.current.x - pointer.current.x) * pk;
    pointer.current.y += (rawPointer.current.y - pointer.current.y) * pk;
    const pointerMoving =
      Math.abs(rawPointer.current.x - pointer.current.x) > 0.0005 ||
      Math.abs(rawPointer.current.y - pointer.current.y) > 0.0005;

    // Read the frame's camera rather than mutating a hook-returned value.
    const camera3d = frameState.camera as THREE.PerspectiveCamera;
    camera3d.position.set(
      current.current.px + pointer.current.x * 0.11,
      current.current.py - pointer.current.y * 0.07 + intro.current.ty,
      current.current.pz + intro.current.z,
    );
    camera3d.lookAt(
      current.current.tx + pointer.current.x * 0.05,
      current.current.ty - pointer.current.y * 0.03,
      current.current.tz,
    );
    if (Math.abs(camera3d.fov - current.current.fov) > 0.001) {
      camera3d.fov = current.current.fov;
      camera3d.updateProjectionMatrix();
    }

    if (moving || pointerMoving) invalidate();
  });

  return null;
}
