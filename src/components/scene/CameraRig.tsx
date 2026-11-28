"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { useFrame, useThree } from "@react-three/fiber";
import { useField } from "@/components/field-provider";
import { sceneConfig } from "@/lib/scene-config";
import type { SceneMode } from "@/types";
import { stationOffset } from "./StationApparatus";

interface CameraState {
  px: number;
  py: number;
  pz: number;
  tx: number;
  ty: number;
  tz: number;
}

/**
 * Discrete field zones. The camera only moves when a zone boundary is crossed,
 * then pauses — it never tracks scroll continuously.
 */
const FIELD_ZONES: ReadonlyArray<{
  at: number;
  pan: [number, number, number];
  target: [number, number, number];
}> = [
  { at: 0, pan: [0, 0, 0], target: [0, 0, 0] },
  { at: 0.3, pan: [-0.18, 0.06, -0.32], target: [0.09, 0, 0] },
  { at: 0.58, pan: [0.2, -0.05, -0.66], target: [-0.07, 0.02, 0] },
  { at: 0.84, pan: [-0.07, 0.09, -1.02], target: [0.05, -0.02, 0] },
];

function zoneFor(progress: number): number {
  const clamped = Math.min(1, Math.max(0, progress));
  let index = 0;
  for (let i = 0; i < FIELD_ZONES.length; i += 1) {
    if (clamped >= FIELD_ZONES[i].at) index = i;
  }
  return index;
}

function presetFor(mode: SceneMode): CameraState {
  const preset = sceneConfig.camera[mode] ?? sceneConfig.camera.field;
  return {
    px: preset.position[0],
    py: preset.position[1],
    pz: preset.position[2],
    tx: preset.target[0],
    ty: preset.target[1],
    tz: preset.target[2],
  };
}

/** GSAP-driven camera choreography. GSAP touches only camera/scene state. */
export function CameraRig() {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const { state } = useField();
  const current = useRef<CameraState>(presetFor("field"));

  const { sceneMode, scrollProgress, selected, hovered, motion } = state;
  const zone = sceneMode === "field" ? zoneFor(scrollProgress) : -1;
  const reduced = motion === "reduced";

  useEffect(() => {
    const destination = presetFor(sceneMode);

    // Scroll movement is field-only; other scene modes keep their own framing.
    if (sceneMode === "field" && zone >= 0) {
      const step = FIELD_ZONES[zone];
      destination.px += step.pan[0];
      destination.py += step.pan[1];
      destination.pz += step.pan[2];
      destination.tx += step.target[0];
      destination.ty += step.target[1];
      destination.tz += step.target[2];
    }

    // Selection and hover add a restrained focus bias, never a jump cut.
    const focusId =
      selected && selected !== "aperture"
        ? selected
        : hovered && hovered !== "aperture"
          ? hovered
          : null;
    const focus = focusId && sceneMode !== "inspector" ? stationOffset(focusId) : null;
    if (focus) {
      destination.px += focus[0] * 0.07;
      destination.py += focus[1] * 0.07;
      destination.pz += focus[2] * 0.05;
      destination.tx += focus[0] * 0.16;
      destination.ty += focus[1] * 0.16;
      destination.tz += focus[2] * 0.05;
    }

    const tween = gsap.to(current.current, {
      ...destination,
      duration: reduced ? sceneConfig.reducedMotionDuration : 1.15,
      ease: "power2.inOut",
      overwrite: "auto",
      onUpdate: invalidate,
      onComplete: invalidate,
    });

    return () => {
      tween.kill();
    };
  }, [sceneMode, zone, selected, hovered, reduced, invalidate]);

  useFrame(() => {
    camera.position.set(current.current.px, current.current.py, current.current.pz);
    camera.lookAt(current.current.tx, current.current.ty, current.current.tz);
  });

  return null;
}
