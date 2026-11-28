"use client";

import { useMemo, useRef } from "react";
import { Html } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { useField } from "@/components/field-provider";
import { createCalibrationGeometry, createFrameGeometry } from "./geometry";
import { useDispose, type SceneResources } from "./resources";

const RINGS = [
  { scale: 3.05, rotation: [0.05, 0.02, 0] as const, z: 0, kind: "titanium" as const },
  { scale: 2.48, rotation: [0.02, 0.42, 0.06] as const, z: 0.38, kind: "etched" as const },
  { scale: 1.92, rotation: [-0.34, -0.1, -0.03] as const, z: -0.28, kind: "titanium" as const },
  { scale: 2.72, rotation: [0.46, 0.16, 0.02] as const, z: -0.82, kind: "interference" as const },
] as const;

const STRUT_COUNT = 10;

/** The monumental central instrument. Purely contextual; all facts live in DOM. */
export function ApertureAssembly({ resources }: { resources: SceneResources }) {
  const { state, setHovered, setSelected, setActiveStation, setInspectorOpen } = useField();
  const invalidate = useThree((s) => s.invalidate);
  const driftRef = useRef<THREE.Group>(null);

  const calibration = useMemo(() => createCalibrationGeometry(), []);
  const frames = useMemo(
    () => [createFrameGeometry(4.9, 4.9), createFrameGeometry(3.4, 3.4), createFrameGeometry(0.92, 0.92)],
    [],
  );

  useDispose(calibration);
  useDispose(frames);

  const active = state.hovered === "aperture" || state.selected === "aperture";
  const { geometries: g, materials: m } = resources;

  useFrame((_, delta) => {
    if (state.motion === "reduced" || !driftRef.current) return;
    driftRef.current.rotation.z += delta * 0.006;
    driftRef.current.rotation.y += delta * 0.0025;
  });

  const clearFocus = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    setSelected(null);
    setActiveStation(null);
    setInspectorOpen(false);
    invalidate();
  };

  return (
    <group>
      <group ref={driftRef}>
        {/* Distinct structural planes: brushed titanium, ceramic and frosted glass. */}
        <mesh geometry={g.plane} material={m.frost} position={[0, 0, -0.9]} rotation={[0.07, -0.06, 0]} scale={[4.8, 4.8, 1]} />
        <mesh geometry={g.plane} material={m.frost} position={[0, 0, -0.35]} rotation={[-0.22, 0.1, 0.03]} scale={[3.1, 3.1, 1]} />
        <mesh geometry={g.annulus} material={m.ceramic} position={[0, 0, -1.05]} scale={2.24} />

        {RINGS.map((ring, index) => {
          const bandMaterial =
            ring.kind === "etched"
              ? active
                ? m.etchedActive
                : m.etched
              : ring.kind === "interference"
                ? m.interference
                : m.titanium;
          return (
            <group key={index} position={[0, 0, ring.z]} rotation={[...ring.rotation]}>
              <mesh geometry={g.annulus} material={bandMaterial} scale={ring.scale} />
              <mesh
                geometry={g.torus}
                material={ring.kind === "interference" ? m.interference : m.titanium}
                scale={ring.scale}
              />
            </group>
          );
        })}

        {/* Fine etched calibration marks on the leading ring. */}
        <lineSegments
          geometry={calibration}
          material={active ? m.etchLinesActive : m.etchLines}
          position={[0, 0, 0.015]}
          scale={3.05}
        />

        {/* Calibration frames sit on separate depth planes. */}
        <lineSegments geometry={frames[0]} material={m.etchLines} position={[0, 0, -1.25]} rotation={[0, 0.07, 0]} />
        <lineSegments geometry={frames[1]} material={m.etchLines} position={[0, 0, 0.62]} rotation={[0.18, -0.1, 0]} />
        <lineSegments geometry={frames[2]} material={active ? m.etchLinesActive : m.etchLines} position={[0, 0, 0.42]} />

        {/* Radial struts tie the rings into a single engineered assembly. */}
        {Array.from({ length: STRUT_COUNT }, (_, i) => {
          const angle = (i / STRUT_COUNT) * Math.PI * 2;
          const radius = 2.48;
          return (
            <mesh
              key={i}
              geometry={g.rod}
              material={m.titanium}
              position={[Math.cos(angle) * radius, Math.sin(angle) * radius, -0.16]}
              rotation={[0, 0, angle - Math.PI / 2]}
              scale={[0.009, 1.12, 0.009]}
            />
          );
        })}

        {/* Central measurement probe: collar, shaft, tip lens and needle. */}
        <group position={[0, 0, 0.08]}>
          <mesh geometry={g.torus} material={m.probe} scale={0.24} />
          <mesh geometry={g.rod} material={m.probe} position={[0, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]} scale={[0.026, 0.92, 0.026]} />
          <mesh geometry={g.cone} material={m.probe} position={[0, 0, 0.63]} rotation={[Math.PI / 2, 0, 0]} scale={[0.05, 0.16, 0.05]} />
          <mesh geometry={g.sphere} material={m.lens} position={[0, 0, 0.74]} scale={[0.072, 0.072, 0.072]} />
          <mesh geometry={g.sphere} material={m.ceramic} position={[0, 0, -0.3]} scale={[0.14, 0.14, 0.14]} />
        </group>
      </group>

      {/* One quiet hit surface keeps hover/click stable across the fine geometry. */}
      <mesh
        geometry={g.plane}
        material={m.hitArea}
        position={[0, 0, -1.35]}
        scale={[6.6, 6.6, 1]}
        onPointerOver={(event) => {
          event.stopPropagation();
          setHovered("aperture");
          invalidate();
        }}
        onPointerOut={() => {
          setHovered(null);
          invalidate();
        }}
        onClick={clearFocus}
      />

      {state.hovered === "aperture" && (
        <Html position={[0, 3.4, 0.4]} center pointerEvents="none" distanceFactor={11} zIndexRange={[20, 0]}>
          <div
            style={{
              fontFamily: "var(--font-instrument, monospace)",
              fontSize: 10,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "var(--frost)",
              background: "var(--graphite)",
              border: "1px solid var(--alloy)",
              padding: "4px 8px",
              whiteSpace: "nowrap",
            }}
          >
            Aperture / 00
          </div>
        </Html>
      )}
    </group>
  );
}
