"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { gsap } from "gsap";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useField } from "@/components/field-provider";
import { sceneConfig } from "@/lib/scene-config";
import { tokens } from "@/lib/tokens";
import { ApertureAssembly } from "./ApertureAssembly";
import { AmbientTicker } from "./AmbientTicker";
import { ArrivalProvider } from "./arrival";
import { CameraRig } from "./CameraRig";
import { LivingField } from "./LivingField";
import { detectSoftwareWebGL, type SceneQuality } from "./quality";
import { StationApparatus } from "./StationApparatus";
import { useSceneResources } from "./resources";

/** The pullback beats ease the hero scale down; GSAP touches scene only. */
function AssemblyRig({ children }: { children: ReactNode }) {
  const groupRef = useRef<THREE.Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  const { state } = useField();
  const t = Math.min(1, Math.max(0, (state.scrollProgress - 0.55) / 0.45));
  const eased = t * t * (3 - 2 * t);
  const scale = state.sceneMode === "field" ? 0.88 - eased * 0.07 : 0.8;

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    const tween = gsap.to(group.scale, {
      x: scale,
      y: scale,
      z: scale,
      duration: state.motion === "reduced" ? sceneConfig.reducedMotionDuration : 1.2,
      ease: "power2.inOut",
      overwrite: "auto",
      onUpdate: invalidate,
      onComplete: invalidate,
    });
    return () => {
      tween.kill();
    };
  }, [scale, state.motion, invalidate]);

  return <group ref={groupRef}>{children}</group>;
}

/** Glacier rim is present only while a station or the aperture is engaged. */
function RimLight() {
  const lightRef = useRef<THREE.DirectionalLight>(null);
  const invalidate = useThree((s) => s.invalidate);
  const { state } = useField();
  const engaged =
    state.hovered !== null || state.selected !== null || state.activeStation !== null;

  useEffect(() => {
    const light = lightRef.current;
    if (!light) return;
    const tween = gsap.to(light, {
      intensity: engaged ? 0.55 : 0,
      duration: state.motion === "reduced" ? sceneConfig.reducedMotionDuration : 0.4,
      ease: "power2.inOut",
      overwrite: "auto",
      onUpdate: invalidate,
      onComplete: invalidate,
    });
    return () => {
      tween.kill();
    };
  }, [engaged, state.motion, invalidate]);

  return <directionalLight ref={lightRef} position={[3, 3, -6]} intensity={0} color={tokens.glacier} />;
}

/** The actual WebGL canvas. Loaded only through SceneMount. */
export default function CanvasScene() {
  const { state } = useField();
  const resources = useSceneResources();
  const [quality] = useState<SceneQuality>(detectSoftwareWebGL);
  const software = quality === "software";

  return (
    <Canvas
      frameloop="demand"
      dpr={software ? 1 : sceneConfig.dpr[state.media]}
      camera={{
        position: sceneConfig.camera.field.position,
        fov: 38,
        near: 0.1,
        far: 80,
      }}
      gl={{ antialias: !software && state.media !== "mobile", alpha: false, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
    >
      <color attach="background" args={[tokens.void]} />

      {/* One coordinated frame source; absent entirely in reduced motion. */}
      <AmbientTicker quality={quality} />
      <ArrivalProvider>
        {/* Three lights maximum: Frost key, Graphite fill, conditional Glacier rim. */}
        <ambientLight intensity={0.46} color={tokens.frost} />
        <directionalLight position={[-4, 6, 7]} intensity={1.75} color={tokens.frost} />
        <directionalLight position={[6, 1, 3]} intensity={0.46} color={tokens.graphite} />
        <RimLight />

        <CameraRig />
        <LivingField resources={resources} quality={quality} />
        <group visible={state.sceneMode === "field" || state.sceneMode === "quiet"}>
          <AssemblyRig>
            <ApertureAssembly resources={resources} />
          </AssemblyRig>
        </group>
        <StationApparatus resources={resources} />
      </ArrivalProvider>
    </Canvas>
  );
}
