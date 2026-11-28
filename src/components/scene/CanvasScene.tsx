"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useField } from "@/components/field-provider";
import { sceneConfig } from "@/lib/scene-config";
import { tokens } from "@/lib/tokens";
import { ApertureAssembly } from "./ApertureAssembly";
import { CameraRig } from "./CameraRig";
import { ContourField } from "./ContourField";
import { ParticleField } from "./ParticleField";
import { StationApparatus } from "./StationApparatus";
import { useSceneResources } from "./resources";

/** Demand rendering only advances when explicitly asked to. */
function DemandTicker({ active }: { active: boolean }) {
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    invalidate();
    if (!active) return;

    let frame = 0;
    let last = 0;
    const tick = (time: number) => {
      if (time - last >= 32) {
        last = time;
        invalidate();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, invalidate]);

  return null;
}

/** Scene-level framing changes are GSAP tweens, never DOM animation. */
function AssemblyRig({ children }: { children: ReactNode }) {
  const groupRef = useRef<THREE.Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  const { state } = useField();

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;

    const framing =
      state.sceneMode === "inspector"
        ? { x: 0.42, scale: 0.82 }
        : state.sceneMode === "stations"
          ? { x: 0, scale: 0.76 }
          : state.sceneMode === "quiet"
            ? { x: 0, scale: 0.86 }
            : { x: 0, scale: 1 };
    const duration =
      state.motion === "reduced" ? sceneConfig.reducedMotionDuration : 1.05;

    const move = gsap.to(group.position, {
      x: framing.x,
      duration,
      ease: "power2.inOut",
      overwrite: "auto",
      onUpdate: invalidate,
    });
    const size = gsap.to(group.scale, {
      x: framing.scale,
      y: framing.scale,
      z: framing.scale,
      duration,
      ease: "power2.inOut",
      overwrite: "auto",
      onUpdate: invalidate,
    });

    return () => {
      move.kill();
      size.kill();
    };
  }, [state.sceneMode, state.motion, invalidate]);

  return <group ref={groupRef}>{children}</group>;
}

/** The actual WebGL canvas. Loaded only through SceneMount. */
export default function CanvasScene() {
  const { state } = useField();
  const resources = useSceneResources();

  return (
    <Canvas
      frameloop="demand"
      dpr={sceneConfig.dpr[state.media]}
      camera={{
        position: sceneConfig.camera.field.position,
        fov: 38,
        near: 0.1,
        far: 80,
      }}
      gl={{ antialias: state.media !== "mobile", alpha: false, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
    >
      <color attach="background" args={[tokens.void]} />

      <ambientLight intensity={0.42} color={tokens.frost} />
      <directionalLight position={[4, 6, 8]} intensity={1.1} color={tokens.frost} />
      <pointLight position={[-5, -2, 3]} intensity={0.55} color={tokens.glacier} distance={18} />
      <pointLight position={[0, 3, -4]} intensity={0.32} color={tokens.interference} distance={16} />

      <DemandTicker active={state.motion === "full"} />
      <CameraRig />

      <ContourField resources={resources} />
      <ParticleField resources={resources} />
      <AssemblyRig>
        <ApertureAssembly resources={resources} />
      </AssemblyRig>
      <StationApparatus resources={resources} />
    </Canvas>
  );
}
