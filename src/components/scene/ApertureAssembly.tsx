"use client";

import { useEffect, useMemo } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useField } from "@/components/field-provider";
import {
  createArcBandGeometry,
  createDatumGeometry,
  createEtchedTicks,
  type ArcBandSpec,
  type TickArcSpec,
} from "./geometry";
import { ContourField } from "./ContourField";
import { SegmentMesh } from "./SegmentMesh";
import { useDispose, type SceneResources } from "./resources";

type MemberKey = "alloy" | "alloyDark" | "probe";
type Vec3 = [number, number, number];

/** Three offset, partial gimbal bands. None of these closes into a full circle. */
const GIMBAL: ReadonlyArray<
  ArcBandSpec & { offset: Vec3; tilt: Vec3; kind: Exclude<MemberKey, "probe"> }
> = [
  {
    radius: 2.3,
    // Starts near twelve o'clock, leaving a clear open wedge in the upper right.
    start: 95,
    end: 205,
    width: 0.1,
    depth: 0.14,
    offset: [-0.32, 0.14, -0.22],
    tilt: [0.157, 0, 0],
    kind: "alloy",
  },
  {
    radius: 1.88,
    start: 105,
    end: 330,
    width: 0.095,
    depth: 0.13,
    offset: [0.3, -0.06, 0.16],
    tilt: [0, -0.244, 0],
    kind: "alloyDark",
  },
  {
    radius: 2.05,
    start: 265,
    end: 350,
    width: 0.085,
    depth: 0.12,
    offset: [-0.1, 0, 0.42],
    tilt: [0, 0, 0.419],
    kind: "alloy",
  },
];

/** Three short segmented rings at different depths; the ticks are shared. */
const INNER: ReadonlyArray<ArcBandSpec & { centre: Vec3 }> = [
  { radius: 1.12, start: 18, end: 76, width: 0.07, depth: 0.1, centre: [0, 0, -0.08] },
  { radius: 1.3, start: 142, end: 202, width: 0.065, depth: 0.095, centre: [0.04, 0, 0.16] },
  { radius: 1.46, start: 266, end: 324, width: 0.06, depth: 0.09, centre: [-0.04, 0, 0.34] },
];

const TRUSS: ReadonlyArray<{ from: Vec3; to: Vec3; thickness: number; kind: MemberKey }> = [
  { from: [-2.12, 1.3, -0.24], to: [-0.28, 0.06, 0.28], thickness: 0.072, kind: "probe" },
  { from: [-1.45, -1.45, -0.12], to: [-0.18, -0.24, 0.22], thickness: 0.034, kind: "alloyDark" },
  { from: [1.62, 1.22, 0.12], to: [0.18, 0.16, 0.36], thickness: 0.03, kind: "alloy" },
  { from: [1.3, -1.42, 0.3], to: [0.26, -0.24, 0.38], thickness: 0.026, kind: "alloyDark" },
  { from: [-0.92, 1.86, -0.3], to: [-0.12, 0.28, 0.14], thickness: 0.023, kind: "alloy" },
  { from: [0.55, 1.72, 0.28], to: [0.16, 0.24, 0.32], thickness: 0.021, kind: "alloyDark" },
  { from: [-0.3, -1.92, 0.4], to: [0.02, -0.28, 0.36], thickness: 0.02, kind: "alloy" },
];

const PROBE_TIP: Vec3 = [0.62, -0.34, 0.92];

/**
 * The hero Aperture Assembly: layered offset arcs, segmented scales, a truss,
 * a matte ceramic core, a precision probe and two suspended measurement planes.
 * Purely contextual — no essential fact exists only here.
 */
export function ApertureAssembly({ resources }: { resources: SceneResources }) {
  const { state, setHovered, setSelected, setActiveStation, setInspectorOpen } = useField();
  const invalidate = useThree((s) => s.invalidate);
  const active = state.hovered === "aperture" || state.selected === "aperture";

  const gimbal = useMemo(() => GIMBAL.map(createArcBandGeometry), []);
  const inner = useMemo(() => INNER.map(createArcBandGeometry), []);
  const ticks = useMemo<TickArcSpec[]>(
    () =>
      INNER.map((arc) => ({
        centre: arc.centre,
        radius: arc.radius,
        start: arc.start,
        end: arc.end,
        step: 5,
        majorEvery: 6,
        length: 0.085,
      })),
    [],
  );
  const etchedTicks = useMemo(() => createEtchedTicks(ticks), [ticks]);
  const planeDatums = useMemo(
    () => [createDatumGeometry(1.6, 2.4), createDatumGeometry(2, 1.2)],
    [],
  );

  const disposables = useMemo(
    () => [...gimbal, ...inner, etchedTicks, ...planeDatums],
    [gimbal, inner, etchedTicks, planeDatums],
  );
  useDispose(disposables);

  useEffect(() => {
    invalidate();
  }, [active, invalidate]);

  const clearFocus = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    setSelected(null);
    setActiveStation(null);
    setInspectorOpen(false);
    invalidate();
  };

  const g = resources.geometries;
  const m = resources.materials;

  return (
    <group position={[0.72, 0, 0]} rotation={[0.14, 0.244, 0]}>
      {/* Rear planes first so the ceramic core and arcs occlude them. */}
      <mesh geometry={g.plane} material={m.frost} position={[-0.98, 0.18, 0.26]} rotation={[0.02, 0.14, -0.03]} scale={[1.6, 2.4, 1]} />
      <lineSegments
        geometry={planeDatums[0]}
        material={active ? m.etchActive : m.etch}
        position={[-0.98, 0.18, 0.275]}
        rotation={[0.02, 0.14, -0.03]}
      />
      <mesh geometry={g.plane} material={m.frost} position={[0.22, -0.62, 0.12]} rotation={[-1.22, 0, -0.05]} scale={[2, 1.2, 1]} />
      <lineSegments
        geometry={planeDatums[1]}
        material={active ? m.etchActive : m.etch}
        position={[0.22, -0.62, 0.135]}
        rotation={[-1.22, 0, -0.05]}
      />

      {/* Machined gimbal bands — each has its own centre, tilt and end caps. */}
      {GIMBAL.map((band, index) => (
        <group key={band.radius} position={band.offset} rotation={band.tilt}>
          <mesh geometry={gimbal[index]} material={m[band.kind]} />
          <mesh geometry={g.disc} material={m.alloyDark} position={[band.radius, 0, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.055, 0.055, 0.7]} />
          <mesh geometry={g.disc} material={m.alloyDark} position={[-band.radius, 0, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.055, 0.055, 0.7]} />
        </group>
      ))}

      {/* Segmented inner scale with merged, etched calibration ticks. */}
      {INNER.map((arc, index) => (
        <mesh key={arc.radius} geometry={inner[index]} material={m.alloyDark} position={arc.centre} />
      ))}
      <lineSegments geometry={etchedTicks} material={active ? m.etchActive : m.etch} />

      {/* Unequal truss members with a dominant diagonal and bolted joints. */}
      {TRUSS.map((member, index) => (
        <SegmentMesh
          key={index}
          from={member.from}
          to={member.to}
          thickness={member.thickness}
          geometry={g.rod}
          material={m[member.kind]}
        />
      ))}
      {[
        [-0.28, 0.06, 0.28],
        [1.62, 1.22, 0.12],
        [-1.45, -1.45, -0.12],
      ].map((joint, index) => (
        <mesh key={index} geometry={g.disc} material={m.probe} position={joint as Vec3} rotation={[Math.PI / 2, 0, 0]} scale={[0.045, 0.045, 0.6]} />
      ))}

      {/* Matte ceramic core with a recessed collar. */}
      <mesh geometry={g.drum} material={m.ceramic} position={[0, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]} scale={[0.42, 0.55, 0.42]} />
      <mesh geometry={g.disc} material={m.ceramicDark} position={[0, 0, -0.23]} rotation={[Math.PI / 2, 0, 0]} scale={[0.44, 0.44, 1]} />
      <mesh geometry={g.torus} material={m.alloyDark} position={[0, 0, 0.34]} scale={0.42} />

      {/* Dark optical lens with six aperture blades; one specular, no glow. */}
      <mesh geometry={g.disc} material={m.lens} position={[0, 0, 0.39]} rotation={[Math.PI / 2, 0, 0]} scale={[0.24, 0.18, 0.24]} />
      {Array.from({ length: 6 }, (_, index) => {
        const angle = (index / 6) * Math.PI * 2;
        return (
          <mesh
            key={index}
            geometry={g.box}
            material={m.alloyDark}
            position={[Math.cos(angle) * 0.17, Math.sin(angle) * 0.17, 0.42]}
            rotation={[0, 0, angle + Math.PI / 2]}
            scale={[0.13, 0.024, 0.012]}
          />
        );
      })}

      {/* Precision probe: collar, shaft, conical tip, counterweight. */}
      <mesh geometry={g.sphere} material={m.probe} position={[0.2, -0.1, 0.36]} scale={[0.075, 0.075, 0.075]} />
      <SegmentMesh from={[0.2, -0.1, 0.36]} to={[0.56, -0.3, 0.8]} thickness={0.034} geometry={g.rod} material={m.probe} />
      <SegmentMesh from={[0.54, -0.29, 0.77]} to={PROBE_TIP} thickness={0.05} geometry={g.cone} material={m.probe} />
      <mesh geometry={g.sphere} material={m.ceramic} position={[-0.06, 0.1, 0.06]} scale={[0.14, 0.14, 0.14]} />
      <mesh geometry={g.sphere} material={m.glacier} position={PROBE_TIP} scale={[0.03, 0.03, 0.03]} />

      <ContourField resources={resources} tip={PROBE_TIP} />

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
    </group>
  );
}
