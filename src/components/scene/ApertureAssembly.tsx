"use client";

import { memo, useEffect, useMemo, useRef } from "react";
import { gsap } from "gsap";
import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { useField } from "@/components/field-provider";
import { animated } from "@/components/motion/animation-guard";
import { useIrisReveal } from "@/components/motion/IrisReveal";
import { tokens } from "@/lib/tokens";
import { useArrival } from "./arrival";
import {
  createArcBandGeometry,
  createDatumGeometry,
  createEtchedTicks,
  type ArcBandSpec,
  type TickArcSpec,
} from "./geometry";
import { ContourField } from "./ContourField";
import { sceneAnchors, APERTURE_ANCHORS } from "@/lib/scene-anchors";
import { SegmentMesh } from "./SegmentMesh";
import { useDispose, type SceneResources } from "./resources";
import { createSweepMaterial, type SweepMaterial } from "./shaders";

type MemberKey = "alloy" | "alloyDark" | "probe";
type Vec3 = [number, number, number];

const DEG = Math.PI / 180;
const SIX_DEG = 6 * DEG;
/** Sawtooth with a short, soft return: a near-constant change across any
 * 500 ms window, so the ambient loop stays legible without a strobe. */
const shimmerWave = (x: number) => {
  const f = ((x % 1) + 1) % 1;
  return f < 0.9 ? f / 0.9 : 1 - (f - 0.9) / 0.1;
};

/**
 * A bounded, procedural image-based light: four palette emitters rendered
 * once into a small cube map. It gives the machined surfaces something to
 * reflect without an external HDRI or a fourth scene light. Memoised so a
 * hover or scroll re-render never re-bakes the cube map.
 */
const HeroEnvironment = memo(function HeroEnvironment() {
  return (
    <Environment frames={1} resolution={64}>
      <Lightformer
        form="rect"
        intensity={1.7}
        color={tokens.frost}
        scale={[7, 2.6, 1]}
        position={[-3.5, 5, 2.5]}
        target={[0, 0, 0]}
      />
      <Lightformer
        form="rect"
        intensity={1.2}
        color={tokens.glacier}
        scale={[1.4, 5.5, 1]}
        position={[5, 1.2, 0.5]}
        target={[0, 0, 0]}
      />
      <Lightformer
        form="rect"
        intensity={2.4}
        color={tokens.frost}
        scale={[5, 0.7, 1]}
        position={[0.5, 2.4, -5]}
        target={[0, 0, 0]}
      />
      <Lightformer
        form="rect"
        intensity={0.5}
        color={tokens.alloy}
        scale={[6, 2, 1]}
        position={[0, -4.5, 1.5]}
        target={[0, 0, 0]}
      />
    </Environment>
  );
});

/**
 * Three offset, partial gimbal bands. None closes into a full circle, and
 * no two share a plane: compound tilts plus unequal radii/centres keep the
 * arcs intersecting in depth instead of nesting into a flat wheel. Bands
 * are wide enough (0.15–0.17 radial) to catch specular breaks face-on.
 */
const GIMBAL: ReadonlyArray<
  ArcBandSpec & { offset: Vec3; tilt: Vec3; kind: Exclude<MemberKey, "probe"> }
> = [
  {
    radius: 2.3,
    start: 35,
    end: 185,
    width: 0.3,
    depth: 0.3,
    offset: [-0.38, 0.18, -0.3],
    tilt: [0.22, 0.12, 0.08],
    kind: "alloy",
  },
  {
    radius: 1.88,
    start: 170,
    end: 300,
    width: 0.26,
    depth: 0.26,
    offset: [0.42, -0.14, 0.05],
    tilt: [0.14, -0.38, -0.1],
    kind: "alloyDark",
  },
  // Two masses (upper-left hero arc + lower-right counter arc) with an
  // open upper-right wedge carry the silhouette. Bands are wide and deep
  // enough to read as machined masses at hero distance, not hairlines.
];

/** One segmented scale ring attached to the assembly, carrying the etched
 *  ticks in the same tilted group (the previous three free-floating arcs
 *  read as disconnected shards, and their ticks ignored the tilt). */
const INNER: ReadonlyArray<ArcBandSpec & { centre: Vec3; tilt: Vec3 }> = [
  { radius: 1.58, start: 24, end: 216, width: 0.13, depth: 0.17, centre: [0.02, 0.02, -0.12], tilt: [0.16, 0.08, 0.04] },
];

/**
 * Three asymmetric members only: one dominant diagonal gantry, one lower
 * brace, one short bracket. The previous seven members all converged on
 * the core and read as bicycle spokes around a wheel.
 */
const TRUSS: ReadonlyArray<{ from: Vec3; to: Vec3; thickness: number; kind: MemberKey }> = [
  { from: [-2.0, 1.05, -0.35], to: [-0.3, 0.05, 0.3], thickness: 0.09, kind: "probe" },
  { from: [1.5, -1.1, -0.2], to: [0.22, -0.2, 0.35], thickness: 0.075, kind: "alloyDark" },
  { from: [-0.7, 1.75, -0.45], to: [-0.15, 0.3, 0.1], thickness: 0.065, kind: "alloy" },
];

const PROBE_TIP: Vec3 = [0.7, -0.38, 1.02];
const TIP_SCALE = 0.065;

/** Sub-progress slice of an arrival scalar (0 before a, 1 after b). */
const seg = (v: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (v - a) / (b - a)));

const PROBE_SEGMENTS: ReadonlyArray<readonly [Vec3, Vec3]> = [
  [[0.04, -0.09, 0.55], [0.62, -0.34, 0.88]],
  [[0.6, -0.33, 0.85], PROBE_TIP],
];

/**
 * The hero Aperture Assembly. Arrival progress values come from one GSAP
 * timeline; every Object3D property is written only by useFrame, from those
 * values plus bounded delta-time ambient oscillation after handoff.
 */
export function ApertureAssembly({ resources }: { resources: SceneResources }) {
  const { state, motionBus, setHovered, setSelected, setActiveStation, setInspectorOpen } =
    useField();
  const { valuesRef } = useArrival();
  const iris = useIrisReveal();
  const invalidate = useThree((s) => s.invalidate);
  const active = state.hovered === "aperture" || state.selected === "aperture";
  const full = animated(state);

  const gimbal = useMemo(() => GIMBAL.map(createArcBandGeometry), []);
  const inner = useMemo(() => INNER.map(createArcBandGeometry), []);
  const ticks = useMemo<TickArcSpec[]>(
    () =>
      INNER.map((arc) => ({
        // Ticks render inside the ring's tilted group, so their geometry is
        // centred on the local origin and the group applies the transform.
        centre: [0, 0, 0] as Vec3,
        radius: arc.radius,
        start: arc.start,
        end: arc.end,
        step: 5,
        majorEvery: 6,
        length: 0.11,
      })),
    [],
  );
  const etchedTicks = useMemo(() => createEtchedTicks(ticks), [ticks]);
  const planeDatums = useMemo(
    () => [createDatumGeometry(1.6, 2.4), createDatumGeometry(2, 1.2)],
    [],
  );
  const tickSweep = useMemo(() => createSweepMaterial("ticks") as SweepMaterial, []);
  const lensSweep = useMemo(() => createSweepMaterial("lens") as SweepMaterial, []);
  // The hero's frosted surfaces get their own material so ambient light
  // breathing never touches the thermal face plane's shared material.
  const heroFrost = useMemo(() => resources.materials.frost.clone(), [resources.materials.frost]);
  // A hero-owned material set. The controlled environment is now present, so
  // the metals can finally read as metals: higher metalness, tighter
  // roughness breaks and explicit envMapIntensity per surface. Station
  // materials stay untouched.
  const heroMaterials = useMemo(() => {
    const alloy = resources.materials.alloy.clone();
    const alloyDark = resources.materials.alloyDark.clone();
    const probe = resources.materials.probe.clone();
    const ceramic = resources.materials.ceramic.clone();
    const glacier = resources.materials.glacier.clone();
    const lens = resources.materials.lens.clone();
    alloy.metalness = 0.86;
    alloy.roughness = 0.3;
    alloy.envMapIntensity = 1.05;
    alloyDark.metalness = 0.78;
    alloyDark.roughness = 0.38;
    alloyDark.envMapIntensity = 0.85;
    probe.metalness = 0.94;
    probe.roughness = 0.17;
    probe.envMapIntensity = 1.2;
    ceramic.metalness = 0.04;
    ceramic.roughness = 0.88;
    ceramic.envMapIntensity = 0.3;
    glacier.metalness = 0.55;
    glacier.roughness = 0.22;
    glacier.envMapIntensity = 0.9;
    lens.metalness = 0.4;
    lens.roughness = 0.08;
    lens.envMapIntensity = 1.25;
    return { alloy, alloyDark, probe, ceramic, glacier, lens };
  }, [resources.materials]);
  const planeSweeps = useMemo(
    () => [createSweepMaterial("plane"), createSweepMaterial("plane")],
    [],
  ) as SweepMaterial[];
  const tickSweepRef = useRef<SweepMaterial>(tickSweep);
  const lensSweepRef = useRef<SweepMaterial>(lensSweep);
  const heroFrostRef = useRef(heroFrost);
  const planeSweepsRef = useRef<SweepMaterial[]>(planeSweeps);
  useEffect(() => {
    tickSweepRef.current = tickSweep;
    lensSweepRef.current = lensSweep;
    heroFrostRef.current = heroFrost;
    planeSweepsRef.current = planeSweeps;
  }, [tickSweep, lensSweep, heroFrost, planeSweeps]);

  const disposables = useMemo(
    () => [
      ...gimbal,
      ...inner,
      etchedTicks,
      ...planeDatums,
      tickSweep,
      lensSweep,
      heroFrost,
      ...Object.values(heroMaterials),
      ...planeSweeps,
    ],
    [gimbal, inner, etchedTicks, planeDatums, tickSweep, lensSweep, heroFrost, heroMaterials, planeSweeps],
  );
  useDispose(disposables);

  const gimbalRefs = useRef<Array<THREE.Group | null>>([]);
  const trussRefs = useRef<Array<THREE.Group | null>>([]);
  const probeRefs = useRef<Array<THREE.Group | null>>([]);
  const coreRef = useRef<THREE.Group | null>(null);
  const irisRefs = useRef<Array<THREE.Mesh | null>>([]);
  const tipRef = useRef<THREE.Mesh | null>(null);
  const planesRef = useRef<Array<THREE.Group | null>>([]);
  const innerRefs = useRef<Array<THREE.Group | null>>([]);
  const jointRefs = useRef<Array<THREE.Mesh | null>>([]);
  const collarRef = useRef<THREE.Mesh | null>(null);
  const counterRef = useRef<THREE.Mesh | null>(null);
  const planeState = useRef({ separation: 0 });
  const gimbalC = useRef({ base: 0, step: 0 });

  useEffect(() => {
    invalidate();
  }, [active, invalidate]);

  // Gimbal C is GSAP-owned: a 6° indexed step over 5 s, then an 8 s dwell.
  // Reduced motion never creates the tween and keeps the step at zero.
  useEffect(() => {
    const step = gimbalC.current;
    step.base = 0;
    step.step = 0;
    if (!full) {
      invalidate();
      return;
    }
    const tween = gsap.to(step, {
      step: SIX_DEG,
      duration: 5,
      ease: "power1.inOut",
      repeat: -1,
      repeatDelay: 8,
      overwrite: "auto",
      onRepeat: () => {
        step.base += SIX_DEG;
      },
    });
    return () => {
      tween.kill();
    };
  }, [full, invalidate]);

  // CALIBRATION planes separate over 700 ms, the horizontal plane trailing
  // by 140 ms; reversing scroll reconnects them. GSAP owns only the scalar.
  const calibrating = state.scrollProgress >= 0.22 && state.scrollProgress <= 0.42;
  useEffect(() => {
    if (!full) {
      planeState.current.separation = 0;
      invalidate();
      return;
    }
    const tween = gsap.to(planeState.current, {
      separation: calibrating ? 1 : 0,
      duration: 0.7,
      ease: "power2.inOut",
      overwrite: "auto",
      onUpdate: invalidate,
      onComplete: invalidate,
    });
    return () => {
      tween.kill();
    };
  }, [calibrating, full, invalidate]);

  useFrame(() => {
    const v = valuesRef.current;
    const signals = motionBus.signals;
    const time = full ? signals.time : 0;
    const energy = full ? signals.energy : 0;
    const envelope = 0.72 + Math.min(0.28, energy * 0.28);

    // Gimbal A/B: long, different axes and periods, bounded below 1°.
    const gA = gimbalRefs.current[0];
    if (gA) {
      gA.rotation.set(
        GIMBAL[0].tilt[0],
        GIMBAL[0].tilt[1],
        GIMBAL[0].tilt[2] +
          (v.gimbalA - 1) * -6 * DEG +
          Math.sin((time * Math.PI * 2) / 24) * 0.9 * DEG * envelope,
      );
      gA.scale.setScalar(0.97 + 0.03 * v.gimbalA);
      const locked = 1 + 0.05 * (1 - v.gimbalA);
      gA.position.set(
        GIMBAL[0].offset[0] * locked,
        GIMBAL[0].offset[1] * locked,
        GIMBAL[0].offset[2] * locked,
      );
    }
    const gB = gimbalRefs.current[1];
    if (gB) {
      gB.rotation.set(
        GIMBAL[1].tilt[0],
        GIMBAL[1].tilt[1] + (v.gimbalB - 1) * 8 * DEG + Math.sin((time * Math.PI * 2) / 37 + Math.PI) * 0.55 * DEG * envelope,
        GIMBAL[1].tilt[2],
      );
      gB.scale.setScalar(0.97 + 0.03 * v.gimbalB);
      const lockedB = 1 + 0.05 * (1 - v.gimbalB);
      gB.position.set(
        GIMBAL[1].offset[0] * lockedB,
        GIMBAL[1].offset[1] * lockedB,
        GIMBAL[1].offset[2] * lockedB,
      );
    }
    const gC = gimbalRefs.current[2];
    if (gC) {
      gC.rotation.set(
        GIMBAL[2].tilt[0],
        GIMBAL[2].tilt[1],
        GIMBAL[2].tilt[2] + (v.gimbalC - 1) * -2 * DEG + gimbalC.current.base + gimbalC.current.step,
      );
      gC.scale.setScalar(0.985 + 0.015 * v.gimbalC);
    }

    // Inner scale ring sweeps into alignment as gimbal B settles.
    for (let i = 0; i < innerRefs.current.length; i += 1) {
      const ring = innerRefs.current[i];
      const arc = INNER[i];
      if (ring && arc) {
        const e = seg(v.gimbalB, 0.15, 0.85);
        ring.rotation.set(arc.tilt[0], arc.tilt[1], arc.tilt[2] + (1 - e) * -0.35);
        ring.scale.setScalar(0.98 + 0.02 * e);
      }
    }

    // Truss members slide in from beyond their far ends, staggered.
    for (let i = 0; i < trussRefs.current.length; i += 1) {
      const member = trussRefs.current[i];
      const spec = TRUSS[i];
      if (member && spec) {
        const e = seg(v.truss, i * 0.2, i * 0.2 + 0.6);
        const dx = spec.from[0] - spec.to[0];
        const dy = spec.from[1] - spec.to[1];
        const dz = spec.from[2] - spec.to[2];
        const dl = Math.hypot(dx, dy, dz) || 1;
        member.position.set((dx / dl) * (1 - e) * 0.22, (dy / dl) * (1 - e) * 0.22, (dz / dl) * (1 - e) * 0.22);
        member.scale.setScalar(0.94 + 0.06 * e);
      }
    }
    // Bolted joints pop in during the last slice of truss assembly.
    const jointE = seg(v.truss, 0.8, 1);
    for (const joint of jointRefs.current) {
      if (joint) joint.scale.setScalar(0.09 * (0.35 + 0.65 * jointE));
    }
    for (let i = 0; i < probeRefs.current.length; i += 1) {
      const shaft = probeRefs.current[i];
      const ends = PROBE_SEGMENTS[i];
      if (shaft && ends) {
        const e = seg(v.probe, i * 0.25, i * 0.25 + 0.6);
        const dx = ends[1][0] - ends[0][0];
        const dy = ends[1][1] - ends[0][1];
        const dz = ends[1][2] - ends[0][2];
        const dl = Math.hypot(dx, dy, dz) || 1;
        shaft.position.set((dx / dl) * (1 - e) * -0.15, (dy / dl) * (1 - e) * -0.15, (dz / dl) * (1 - e) * -0.15);
        shaft.scale.setScalar(0.94 + 0.06 * e);
      }
    }
    if (coreRef.current) {
      coreRef.current.scale.setScalar(0.92 + 0.08 * v.core);
      coreRef.current.rotation.set(-0.12, -0.38 + (1 - v.core) * -0.22, 0.1);
    }
    if (collarRef.current) {
      collarRef.current.scale.setScalar(0.1 * (0.4 + 0.6 * seg(v.core, 0.85, 1)));
    }
    if (counterRef.current) {
      counterRef.current.scale.setScalar(0.18 * (0.4 + 0.6 * seg(v.probe, 0.85, 1)));
    }

    // Iris blades rotate 8° -> 0° once on arrival, then hold. FX-08 adds a
    // bounded 6° sweep on each phase settle; GSAP owns only the scalar.
    const settleSweep = v.done > 0.5 ? (1 - iris.current.value) * 6 * DEG : 0;
    for (let i = 0; i < irisRefs.current.length; i += 1) {
      const blade = irisRefs.current[i];
      if (blade) {
        const angle = (i / 6) * Math.PI * 2;
        const radius = 0.24 + 0.07 * (1 - v.iris);
        blade.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0.6);
        blade.rotation.z =
          angle + Math.PI / 2 + (1 - v.iris) * 8 * DEG + settleSweep;
      }
    }

    // Two discrete probe taps; the Glacier tip dims so the travelling beat
    // light is the frame's only Glacier focal role.
    if (tipRef.current) {
      const tap = 1 + v.tap1 * 0.06 + v.tap2 * 0.06;
      tipRef.current.scale.setScalar(
        TIP_SCALE * tap * (1 - 0.85 * v.glow) * (0.45 + 0.55 * seg(v.probe, 0.8, 1)),
      );
    }

    // Calibration planes: +0.17 z / -0.17 y with a 140 ms lead/lag.
    const sep = planeState.current.separation;
    if (planesRef.current[0]) {
      planesRef.current[0].position.z = 0.26 + 0.17 * Math.min(1, sep * 1.2);
      planesRef.current[0].scale.setScalar(0.96 + 0.04 * v.planes);
    }
    if (planesRef.current[1]) {
      const trailing = Math.max(0, (sep - 0.14) / 0.86);
      planesRef.current[1].position.y = -0.62 - 0.1 * trailing;
      planesRef.current[1].scale.setScalar(0.96 + 0.04 * v.planes);
    }

    // Frosted surfaces gently catch the ambient light within the approved
    // 0.12–0.18 alpha range. A soft sawtooth keeps a near-constant change
    // across any 500 ms window without a strobe or a sine's dead phase.
    heroFrostRef.current.opacity = 0.1 + 0.08 * shimmerWave(time) * v.done;

    // FE-04: beat sweep is GSAP-owned, ambient sweep is delta-time owned.
    const cycle = time % 7;
    const ambient = cycle < 1.2 ? cycle / 1.2 : -1;
    tickSweepRef.current.uniforms.uBeatSweep.value = v.beatSweep;
    tickSweepRef.current.uniforms.uAmbientSweep.value = ambient;
    tickSweepRef.current.uniforms.uAmbientSweep2.value = -1;
    lensSweepRef.current.uniforms.uBeatSweep.value = v.beatSweep;
    lensSweepRef.current.uniforms.uAmbientSweep.value = ambient;
    lensSweepRef.current.uniforms.uAmbientSweep2.value = -1;

    // A narrow travelling highlight crosses each measurement surface on a
    // short, deliberate cadence. This is a specular pass, never a new hue or
    // glow, and it is the legible frame-to-frame anchor at rest.
    for (let i = 0; i < planeSweepsRef.current.length; i += 1) {
      const uniforms = planeSweepsRef.current[i].uniforms;
      uniforms.uBeatSweep.value = v.beatSweep;
      const sweepCycle = (time + i * 0.5) % 1.4;
      const secondCycle = (time * 1.17 + 0.62 + i * 0.35) % 1.4;
      uniforms.uAmbientSweep.value = full && sweepCycle < 1.15 ? sweepCycle / 1.15 : -1;
      uniforms.uAmbientSweep2.value = full && secondCycle < 1.15 ? secondCycle / 1.15 : -1;
    }
  });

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
    <group position={[0.85, -0.05, 0]} rotation={[0.2, 0.42, -0.05]}>
      <HeroEnvironment />
      {/* No frosted measurement planes: the translucent slabs read as grey
          rectangles floating in front of the object and flattened the
          composition. Subtraction first — the arcs, gantry, core and probe
          carry the silhouette alone. (planesRef separation state remains
          for arrival values but no longer has meshes to move.) */}

      {/* Machined gimbal bands — each has its own centre, tilt and end caps. */}
      {GIMBAL.map((band, index) => (
        <group
          key={band.radius}
          ref={(node) => {
            gimbalRefs.current[index] = node;
          }}
          position={band.offset}
          rotation={band.tilt}
        >
          {/* No separate cap meshes: bands already carry machined end caps
              in their profile. (Scaled disc caps rendered as floating
              leaf-shaped shards at the arc ends.) */}
          <mesh geometry={gimbal[index]} material={heroMaterials[band.kind]} />
        </group>
      ))}

      {/* Segmented scale ring with merged, etched calibration ticks — ticks
          live in the ring's own tilted group so marks sit on the band. */}
      {INNER.map((arc, index) => (
        <group
          key={arc.radius}
          ref={
            index === 0
              ? (node) => {
                  innerRefs.current[index] = node;
                  sceneAnchors.register(
                    APERTURE_ANCHORS.inner,
                    node as never,
                  );
                }
              : (node) => {
                  innerRefs.current[index] = node;
                }
          }
          position={arc.centre}
          rotation={arc.tilt}
        >
          <mesh geometry={inner[index]} material={heroMaterials.alloyDark} />
          <lineSegments geometry={etchedTicks} material={active ? m.etchActive : m.etch} />
          {/* FE-04 optical sweep over the tick path, never an emissive glow. */}
          <lineSegments geometry={etchedTicks} material={tickSweep} renderOrder={2} />
        </group>
      ))}

      {/* Unequal truss members with a dominant diagonal and bolted joints. */}
      {TRUSS.map((member, index) => (
        <group
          key={index}
          ref={(node) => {
            trussRefs.current[index] = node;
          }}
        >
          <SegmentMesh from={member.from} to={member.to} thickness={member.thickness} geometry={g.rod} material={heroMaterials[member.kind]} />
        </group>
      ))}
      {[
        [-0.3, 0.05, 0.3],
        [-2.0, 1.05, -0.35],
        [1.5, -1.1, -0.2],
      ].map((joint, index) => (
        <mesh
          key={index}
          ref={(node) => {
            jointRefs.current[index] = node;
          }}
          geometry={g.sphere}
          material={heroMaterials.probe}
          position={joint as Vec3}
          scale={[0.09, 0.09, 0.09]}
        />
      ))}

      {/*
        Matte ceramic core with recessed collar, lens and iris blades in one
        yawed group: the drum axis sits diagonally to camera so the core
        reads as a three-dimensional machined hub (side + face + collar),
        not a flat disc staring straight at the viewer.
      */}
      <group
        ref={(node) => {
          coreRef.current = node;
          sceneAnchors.register(APERTURE_ANCHORS.core, node as never);
        }}
        rotation={[-0.12, -0.38, 0.1]}
      >
        <mesh geometry={g.drum} material={heroMaterials.alloyDark} position={[0, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]} scale={[0.62, 0.85, 0.62]} />
        <mesh geometry={g.disc} material={heroMaterials.ceramic} position={[0, 0, -0.3]} rotation={[Math.PI / 2, 0, 0]} scale={[0.58, 0.58, 1]} />
        {/* Frosted face attached to the drum front: catches the key light and
            the travelling sweep, giving the core a solid readable face. */}
        <mesh geometry={g.disc} material={heroFrost} position={[0, 0, 0.34]} rotation={[Math.PI / 2, 0, 0]} scale={[0.5, 0.5, 0.3]} />
        <mesh geometry={g.torus} material={heroMaterials.alloy} position={[0, 0, 0.52]} scale={0.62} />
        {/* Machined bezel: a short collar around the optical face with six
            bolt heads, so the hub reads as a stepped housing, not one disc. */}
        <mesh geometry={g.drum} material={heroMaterials.alloyDark} position={[0, 0, 0.42]} rotation={[Math.PI / 2, 0, 0]} scale={[0.72, 0.16, 0.72]} />
        {Array.from({ length: 6 }, (_, index) => {
          const angle = (index / 6) * Math.PI * 2 + Math.PI / 6;
          return (
            <mesh
              key={`bolt-${index}`}
              geometry={g.sphere}
              material={heroMaterials.alloy}
              position={[Math.cos(angle) * 0.63, Math.sin(angle) * 0.63, 0.505]}
              scale={[0.026, 0.026, 0.026]}
            />
          );
        })}
        {/* Dark optical lens with six aperture blades; one specular, no glow. */}
        <mesh geometry={g.disc} material={heroMaterials.lens} position={[0, 0, 0.57]} rotation={[Math.PI / 2, 0, 0]} scale={[0.34, 0.26, 0.34]} />
        <mesh geometry={g.disc} material={lensSweep} position={[0, 0, 0.585]} rotation={[Math.PI / 2, 0, 0]} scale={[0.34, 0.26, 0.34]} renderOrder={2} />
        {Array.from({ length: 6 }, (_, index) => {
          const angle = (index / 6) * Math.PI * 2;
          return (
            <mesh
              key={index}
              ref={(node) => {
                irisRefs.current[index] = node;
              }}
              geometry={g.box}
              material={heroMaterials.alloyDark}
              position={[Math.cos(angle) * 0.24, Math.sin(angle) * 0.24, 0.6]}
              rotation={[0, 0, angle + Math.PI / 2]}
              scale={[0.18, 0.035, 0.014]}
            />
          );
        })}
      </group>

      {/* Precision probe: collar, shaft, conical tip, counterweight. The
          collar sits on the yawed core face (rotated [0.2,-0.1,0.42] by the
          core group's -0.38 yaw). */}
      <mesh
        ref={collarRef}
        geometry={g.sphere}
        material={heroMaterials.probe}
        position={[0.04, -0.09, 0.55]}
        scale={[0.1, 0.1, 0.1]}
      />
      <group
        ref={(node) => {
          probeRefs.current[0] = node;
        }}
      >
        <SegmentMesh from={[0.04, -0.09, 0.55]} to={[0.62, -0.34, 0.88]} thickness={0.05} geometry={g.rod} material={heroMaterials.probe} />
      </group>
      <group
        ref={(node) => {
          probeRefs.current[1] = node;
        }}
      >
        <SegmentMesh from={[0.6, -0.33, 0.85]} to={PROBE_TIP} thickness={0.07} geometry={g.cone} material={heroMaterials.probe} />
      </group>
      <mesh
        ref={counterRef}
        geometry={g.sphere}
        material={heroMaterials.ceramic}
        position={[-0.06, 0.1, 0.06]}
        scale={[0.18, 0.18, 0.18]}
      />
      <mesh
        ref={(node) => {
          tipRef.current = node;
          sceneAnchors.register(APERTURE_ANCHORS.tip, node as never);
        }}
        geometry={g.sphere}
        material={heroMaterials.glacier}
        position={PROBE_TIP}
        scale={[TIP_SCALE, TIP_SCALE, TIP_SCALE]}
      />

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
