"use client";

/**
 * Unmounted since the atmospheric-only decision (2026-12-14 audit F-01):
 * this apparatus was never visible on any route (scene mode "stations"
 * only occurs on /research, which mounts no canvas). Retained in the repo
 * for a possible future /research mount — do not import. The exported
 * `stationOffset` / `STATION_LAYOUT` helpers intentionally stay: the
 * forbidden-in-this-sprint motion effects (DisintegrationBurst,
 * TunnelTransition) still import `stationOffset`, so removing it would
 * break the build.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import * as THREE from "three";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useField } from "@/components/field-provider";
import { tokens } from "@/lib/tokens";
import { SpecimenFlip, useSpecimenFlip } from "@/components/motion/SpecimenFlip";
import type { ProjectSlug, StationId } from "@/types";
import {
  createFacetEdges,
  createFrameGeometry,
  createPolylineGeometry,
  createRuledLines,
  createThermalContours,
} from "./geometry";
import { SegmentMesh } from "./SegmentMesh";
import { useDispose, type SceneResources } from "./resources";
import {
  createFilamentMaterial,
  createRevealMaterial,
  createThermalPhaseMaterial,
  shaderPalette,
  type FilamentMaterial,
  type RevealUniforms,
  type ThermalMaterial,
} from "./shaders";

interface StationDefinition {
  id: ProjectSlug;
  index: string;
  label: string;
  variant: "evidence" | "knowledge" | "thermal";
  position: [number, number, number];
}

/** Three spatially separated apparatuses on the research rail. */
export const STATION_LAYOUT: readonly StationDefinition[] = [
  // Pulled inside the stations camera frustum (was ±6.4 / −4.3 at z≈11.5,
  // which projected the trio to faint slivers at the frame edges).
  { id: "parallm-pybamm", index: "01", label: "Evidence trace", variant: "evidence", position: [-3.1, 1.05, -0.8] },
  { id: "cheme-llm", index: "02", label: "Knowledge engine", variant: "knowledge", position: [3.1, 0.85, -0.9] },
  { id: "battery-thermal", index: "03", label: "Thermal field", variant: "thermal", position: [0, -2.0, -0.7] },
] as const;

/** World-space centre of a station, used by the camera choreography. */
export function stationOffset(id: StationId): [number, number, number] | null {
  const found = STATION_LAYOUT.find((station) => station.id === id);
  return found ? found.position : null;
}

type Vec3 = [number, number, number];
const DEG = Math.PI / 180;

interface StageDetail {
  slug: string;
  id: string;
  label: string;
}

/** Advisory CustomEvents dispatched by the research agent. Plain function so
 * handlers can mutate refs without being treated as hook arguments. */
function listenStationEvents(
  slug: ProjectSlug,
  handlers: {
    stage: (detail: StageDetail) => void;
    metric: (detail: StageDetail) => void;
    clear: () => void;
  },
): () => void {
  if (typeof window === "undefined") return () => undefined;
  const stage = (event: Event) => {
    const detail = (event as CustomEvent<StageDetail>).detail;
    if (detail?.slug === slug) handlers.stage(detail);
  };
  const metric = (event: Event) => {
    const detail = (event as CustomEvent<StageDetail>).detail;
    if (detail?.slug === slug) handlers.metric(detail);
  };
  const clear = () => handlers.clear();
  window.addEventListener("field:station-stage", stage);
  window.addEventListener("field:station-metric", metric);
  window.addEventListener("field:station-clear", clear);
  return () => {
    window.removeEventListener("field:station-stage", stage);
    window.removeEventListener("field:station-metric", metric);
    window.removeEventListener("field:station-clear", clear);
  };
}

function hashIndex(id: string, length: number): number {
  const sum = Array.from(id).reduce((total, char) => total + char.charCodeAt(0), 0);
  return length > 0 ? sum % length : 0;
}

/* ------------------------------------------------------------------ *
 * 01 — EVIDENCE TRACE: sheets separate in z and yaw, paths reveal
 * progressively, only the selected path carries the Glacier role.
 * ------------------------------------------------------------------ */

const SHEETS: ReadonlyArray<{ position: Vec3; width: number; height: number; yaw: number; seed: number }> = [
  { position: [-1.22, 0.28, -0.52], width: 1.05, height: 1.42, yaw: -0.14, seed: 11 },
  { position: [-0.62, 0.1, -0.3], width: 1.1, height: 1.5, yaw: -0.07, seed: 23 },
  { position: [0.02, -0.04, -0.05], width: 1.16, height: 1.58, yaw: 0.02, seed: 37 },
  { position: [0.66, -0.18, 0.2], width: 1.08, height: 1.48, yaw: 0.09, seed: 41 },
  { position: [1.26, -0.34, 0.45], width: 1, height: 1.36, yaw: 0.16, seed: 53 },
];

const STAGE_X = [-1.25, -0.62, 0, 0.62, 1.25];
const PARAMETER_NODES: Vec3[] = [
  [0.18, 0.62, 0.8],
  [0.54, 0.44, 0.86],
  [0.9, 0.6, 0.78],
];

function EvidenceTrace({ resources, active }: { resources: SceneResources; active: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  const { state, motionBus } = useField();
  const reduced = state.motion === "reduced";
  const media = state.media;
  const rows = media === "mobile" ? 10 : 22;

  const ruled = useMemo(
    () => SHEETS.map((sheet) => createRuledLines(sheet.seed, rows, sheet.width * 0.86, sheet.height * 0.82)),
    [rows],
  );
  const borders = useMemo(
    () => SHEETS.map((sheet) => createFrameGeometry(sheet.width, sheet.height)),
    [],
  );
  const paths = useMemo(
    () =>
      STAGE_X.map((x, index) =>
        createPolylineGeometry([
          [x, -1.02, 0.72],
          [x, -0.52, 0.78],
          [x * 0.58 + 0.08, 0.08, 0.84],
          PARAMETER_NODES[index % PARAMETER_NODES.length],
        ]),
      ),
    [],
  );
  const revealMaterials = useMemo(
    () => paths.map(() => createRevealMaterial(false)),
    [paths],
  );
  const warning = useMemo(
    () => new THREE.MeshBasicMaterial({ color: tokens.interference, transparent: true, opacity: 0.5 }),
    [],
  );

  const disposables = useMemo(
    () => [...ruled, ...borders, ...paths, ...revealMaterials, warning],
    [ruled, borders, paths, revealMaterials, warning],
  );
  useDispose(disposables);

  const sheetsRef = useRef<Array<THREE.Group | null>>([]);
  const warningRef = useRef<THREE.Mesh | null>(null);
  const separation = useRef({ value: 0 });
  const selection = useRef({ value: 0 });
  const [stage, setStage] = useState(0);
  const [warningOn, setWarningOn] = useState(false);
  const revealRef = useRef<Array<{ value: number }>>([]);
  const revealMaterialsRef = useRef(revealMaterials);
  useEffect(() => {
    revealRef.current = paths.map(() => ({ value: 0 }));
    revealMaterialsRef.current = revealMaterials;
  }, [paths, revealMaterials]);

  const applyStage = useCallback((index: number, warningHint: boolean) => {
    setStage(index);
    setWarningOn(warningHint);
    if (reduced) {
      separation.current.value = 1;
      selection.current.value = 1;
      revealRef.current.forEach((item) => {
        item.value = 1;
      });
    } else {
      gsap.to(selection.current, { value: 1, duration: 0.35, ease: "power2.out", overwrite: "auto" });
      revealRef.current.forEach((item, i) => {
        gsap.to(item, { value: 1, duration: 0.7, delay: i * 0.12, ease: "power2.out", overwrite: "auto" });
      });
    }
    if (warningRef.current) warningRef.current.visible = warningHint;
    invalidate();
  }, [reduced, invalidate]);

  useEffect(
    () =>
      listenStationEvents("parallm-pybamm", {
        stage: (detail) => applyStage(hashIndex(detail.id, STAGE_X.length), /valid|warning|unvalidated/i.test(detail.id + detail.label)),
        metric: () => undefined,
        clear: () => {
          setStage(0);
          setWarningOn(false);
          if (warningRef.current) warningRef.current.visible = false;
          if (reduced) {
            separation.current.value = 0;
            selection.current.value = 0;
            revealRef.current.forEach((item) => {
              item.value = 0;
            });
          } else {
            gsap.to(separation.current, { value: 0, duration: 0.6, overwrite: "auto" });
            gsap.to(selection.current, { value: 0, duration: 0.6, overwrite: "auto" });
            revealRef.current.forEach((item) => {
              gsap.to(item, { value: 0, duration: 0.5, overwrite: "auto" });
            });
          }
          invalidate();
        },
      }),
    [applyStage, reduced, invalidate],
  );

  useEffect(() => {
    if (reduced) {
      separation.current.value = active ? 1 : 0;
    } else {
      gsap.to(separation.current, {
        value: active ? 1 : 0,
        duration: 0.6,
        ease: "power2.inOut",
        overwrite: "auto",
      });
    }
    invalidate();
  }, [active, reduced, invalidate, separation]);

  useFrame(() => {
    const signals = motionBus.signals;
    const time = reduced ? 0 : signals.time;
    for (let i = 0; i < SHEETS.length; i += 1) {
      const group = sheetsRef.current[i];
      if (!group) continue;
      const sheet = SHEETS[i];
      const forward = i === stage ? 0.18 * selection.current.value : 0;
      group.position.z = sheet.position[2] + i * 0.12 * separation.current.value + forward;
      group.rotation.y = sheet.yaw + (i % 2 === 0 ? 1 : -1) * 1.5 * DEG * separation.current.value;
    }
    for (let i = 0; i < revealMaterialsRef.current.length; i += 1) {
      const uniforms = revealMaterialsRef.current[i].uniforms as unknown as RevealUniforms;
      uniforms.uReveal.value = revealRef.current[i]?.value ?? 0;
      uniforms.uColour.value.copy(
        i === stage && selection.current.value > 0.01 ? shaderPalette.glacier : shaderPalette.alloy,
      );
      uniforms.uOpacity.value = i === stage ? 0.9 : 0.24;
    }
    if (warningRef.current) {
      warningRef.current.rotation.z = Math.sin(time * 0.8) * 0.02;
    }
  });

  const g = resources.geometries;
  const m = resources.materials;

  return (
    <group>
      {SHEETS.map((sheet, index) => (
        <group
          key={sheet.seed}
          ref={(node) => {
            sheetsRef.current[index] = node;
          }}
          position={sheet.position}
          rotation={[-0.12, sheet.yaw, 0]}
        >
          <mesh geometry={g.box} material={m.sheet} scale={[sheet.width, sheet.height, 0.018]} />
          <lineSegments geometry={ruled[index]} material={index === stage ? m.etchActive : m.sheetLine} position={[0, 0, 0.012]} />
          <lineSegments geometry={borders[index]} material={m.etch} position={[0, 0, 0.013]} />
        </group>
      ))}

      {paths.map((path, index) => (
        <lineSegments key={index} geometry={path} material={revealMaterials[index]} />
      ))}

      {STAGE_X.map((x, index) => (
        <mesh
          key={index}
          geometry={g.disc}
          material={index === stage ? m.glacier : m.alloy}
          position={[x, -1.02, 0.72]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[index === stage ? 0.085 : 0.066, index === stage ? 0.085 : 0.066, 0.55]}
          onClick={(event: ThreeEvent<MouseEvent>) => {
            event.stopPropagation();
            applyStage(index, index === 3);
            invalidate();
          }}
        />
      ))}

      {PARAMETER_NODES.map((node, index) => (
        <mesh key={index} geometry={g.disc} material={m.alloy} position={node} rotation={[Math.PI / 2, 0, 0]} scale={[0.052, 0.052, 0.5]} />
      ))}

      <mesh
        ref={(node) => {
          warningRef.current = node;
        }}
        geometry={g.box}
        material={warning}
        position={[1.42, -0.88, 0.76]}
        scale={[0.16, 0.012, 0.012]}
        visible={warningOn}
      />
      <SegmentMesh from={[-1.45, -1.02, 0.7]} to={[1.45, -1.02, 0.7]} thickness={0.016} geometry={g.rod} material={m.alloyDark} />
    </group>
  );
}

/* ------------------------------------------------------------------ *
 * 02 — KNOWLEDGE ENGINE: strata assemble bottom-up, chosen layer rises,
 * faceted core steps 4° per selection and rests between moves.
 * ------------------------------------------------------------------ */

const STRATA: ReadonlyArray<{ y: number; width: number; depth: number; material: keyof SceneResources["materials"] }> = [
  { y: 0.92, width: 2.5, depth: 1.65, material: "stratum0" },
  { y: 0.31, width: 2.35, depth: 1.55, material: "stratum1" },
  { y: -0.3, width: 2.2, depth: 1.45, material: "stratum2" },
  { y: -0.91, width: 2.05, depth: 1.35, material: "stratum3" },
];

function KnowledgeEngine({ resources, active }: { resources: SceneResources; active: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  const { state, motionBus } = useField();
  const reduced = state.motion === "reduced";

  // FX-04 production beat: the solid strata dim to 0.12 while the existing
  // sample points travel into the faceted core. Local clones keep the shared
  // resource set untouched, so other stations keep their V2 appearance.
  const strataMaterials = useMemo(
    () => STRATA.map((stratum) => {
      const material = resources.materials[stratum.material].clone();
      material.transparent = true;
      return material;
    }),
    [resources.materials],
  );
  useDispose(strataMaterials);
  const strataMaterialsRef = useRef(strataMaterials);
  useEffect(() => {
    strataMaterialsRef.current = strataMaterials;
  }, [strataMaterials]);
  const fade = useRef({ value: 0 });
  const fadeTween = useRef<gsap.core.Animation | null>(null);
  useEffect(() => {
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<{ id: string; action: string }>).detail;
      if (!detail || detail.id !== "disintegration" || detail.action === "end") return;
      if (reduced) {
        fade.current.value = 0;
        invalidate();
        return;
      }
      fadeTween.current?.kill();
      fade.current.value = 0;
      fadeTween.current = gsap
        .timeline({ onUpdate: invalidate, onComplete: invalidate })
        .to(fade.current, { value: 1, duration: 0.3, ease: "power2.out" })
        .to(fade.current, { value: 1, duration: 1.5 })
        .to(fade.current, { value: 0, duration: 0.7, ease: "power2.inOut" });
    };
    window.addEventListener("field:v3-effect", listener);
    return () => {
      window.removeEventListener("field:v3-effect", listener);
      fadeTween.current?.kill();
    };
  }, [reduced, invalidate]);

  const borders = useMemo(
    () => STRATA.map((stratum) => createFrameGeometry(stratum.width, stratum.depth)),
    [],
  );
  const facetEdges = useMemo(() => createFacetEdges(), []);
  const paths = useMemo(
    () =>
      STRATA.map((stratum, index) =>
        createPolylineGeometry([
          [-1.25, -1.35, 0.95],
          [-1.05 + index * 0.08, stratum.y - 0.06, 0.9],
          [-0.7 + index * 0.1, stratum.y + 0.04, 0.82],
          [-0.34 + index * 0.07, stratum.y + 0.08, 0.64],
          [0, 0.02, 0.5],
        ]),
      ),
    [],
  );
  const activePathMaterial = useMemo(() => resources.materials.pathActive.clone(), [resources.materials.pathActive]);
  const dashMaterial = useMemo(() => createFilamentMaterial(0) as FilamentMaterial, []);

  const disposables = useMemo(
    () => [...borders, facetEdges, ...paths, activePathMaterial, dashMaterial],
    [borders, facetEdges, paths, activePathMaterial, dashMaterial],
  );
  useDispose(disposables);

  const strataRef = useRef<Array<THREE.Group | null>>([]);
  const coreRef = useRef<THREE.Group | null>(null);
  const assembly = useRef({ value: 0 });
  const rise = useRef({ value: 0 });
  const coreStep = useRef({ angle: 0 });
  const [layer, setLayer] = useState(1);
  const [dashPath, setDashPath] = useState(1);
  const activePathMaterialRef = useRef(activePathMaterial);
  const dashMaterialRef = useRef(dashMaterial);
  useEffect(() => {
    activePathMaterialRef.current = activePathMaterial;
    dashMaterialRef.current = dashMaterial;
  }, [activePathMaterial, dashMaterial]);

  const selectLayer = useCallback((index: number) => {
    setLayer(index);
    setDashPath(index);
    if (reduced) {
      assembly.current.value = 1;
      rise.current.value = 1;
    } else {
      gsap.to(rise.current, { value: 1, duration: 0.7, ease: "power2.inOut", overwrite: "auto" });
      gsap.to(coreStep.current, {
        angle: coreStep.current.angle + 4 * DEG,
        duration: 0.55,
        ease: "power2.inOut",
        overwrite: "auto",
      });
      gsap.fromTo(
        activePathMaterialRef.current,
        { opacity: 0.12 },
        { opacity: 0.92, duration: 0.9, ease: "power2.inOut", overwrite: "auto" },
      );
    }
    invalidate();
  }, [reduced, invalidate]);

  useEffect(
    () =>
      listenStationEvents("cheme-llm", {
        stage: (detail) => selectLayer(hashIndex(detail.id, STRATA.length)),
        metric: () => undefined,
        clear: () => {
          setLayer(1);
          if (reduced) {
            rise.current.value = 0;
          } else {
            gsap.to(rise.current, { value: 0, duration: 0.6, overwrite: "auto" });
          }
          invalidate();
        },
      }),
    [selectLayer, reduced, invalidate],
  );

  useEffect(() => {
    if (reduced) {
      assembly.current.value = active ? 1 : 0;
    } else {
      gsap.to(assembly.current, {
        value: active ? 1 : 0,
        duration: 0.7,
        ease: "power2.inOut",
        overwrite: "auto",
      });
    }
    invalidate();
  }, [active, reduced, invalidate, assembly]);

  useFrame(() => {
    const time = reduced ? 0 : motionBus.signals.time;
    const dim = 1 - 0.88 * fade.current.value;
    for (let i = 0; i < STRATA.length; i += 1) {
      strataMaterialsRef.current[i].opacity = dim;
      const group = strataRef.current[i];
      if (!group) continue;
      const collapsed = (i % 2 === 0 ? -0.14 : 0.14) * (1 - assembly.current.value);
      const settle = i === layer ? 0.06 : -0.02;
      group.position.y = STRATA[i].y + collapsed + settle * rise.current.value;
    }
    if (coreRef.current) coreRef.current.rotation.y = coreStep.current.angle;
    dashMaterialRef.current.uniforms.uTime.value = time;
    dashMaterialRef.current.uniforms.uEnergy.value = reduced ? 0 : motionBus.signals.energy;
    dashMaterialRef.current.uniforms.uOpacity.value = active ? 0.12 : 0;
  });

  const g = resources.geometries;
  const m = resources.materials;

  return (
    <group>
      {STRATA.map((stratum, index) => (
        <group
          key={stratum.y}
          ref={(node) => {
            strataRef.current[index] = node;
          }}
        >
          <mesh
            geometry={g.box}
            material={strataMaterials[index]}
            position={[0, stratum.y, 0]}
            scale={[stratum.width, 0.075, stratum.depth]}
            onClick={(event: ThreeEvent<MouseEvent>) => {
              event.stopPropagation();
              selectLayer(index);
            }}
            onPointerOver={(event: ThreeEvent<PointerEvent>) => {
              event.stopPropagation();
              selectLayer(index);
            }}
          />
          <lineSegments geometry={borders[index]} material={index === layer || active ? m.etchActive : m.etch} position={[0, stratum.y + 0.042, 0]} rotation={[-Math.PI / 2, 0, 0]} />
        </group>
      ))}

      <group
        ref={(node) => {
          coreRef.current = node;
        }}
      >
        <mesh geometry={g.icosa} material={m.alloyDark} position={[0, 0.02, 0.35]} scale={0.44} />
        <mesh geometry={g.icosa} material={m.ceramic} position={[0, 0.02, 0.35]} scale={0.36} />
        <lineSegments geometry={facetEdges} material={m.facetEdge} position={[0, 0.02, 0.35]} scale={0.45} />
      </group>

      <mesh geometry={g.disc} material={m.probe} position={[-1.25, -1.35, 0.95]} rotation={[Math.PI / 2, 0, 0]} scale={[0.07, 0.07, 0.55]} />
      {paths.map((path, index) => (
        <lineSegments key={index} geometry={path} material={index === layer ? activePathMaterial : m.path} />
      ))}
      <lineSegments geometry={paths[dashPath]} material={dashMaterial} />
    </group>
  );
}

/* ------------------------------------------------------------------ *
 * 03 — THERMAL FIELD: fixed cross-section; documented metric changes
 * re-space isotherms and a uPhase wave travels outward from the centre.
 * ------------------------------------------------------------------ */

const PLATE_MATERIALS: ReadonlyArray<keyof SceneResources["materials"]> = [
  "alloyDark", "ceramic", "stratum1", "alloy", "ceramic", "stratum1", "alloyDark", "ceramic",
];
const SPACINGS = [0.92, 1, 1.08];

function ThermalField({ resources, active }: { resources: SceneResources; active: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  const { state } = useField();
  const flip = useSpecimenFlip();
  const reduced = state.motion === "reduced";
  // V06: on an inspector route the documented 8 mm slab is centred inside the
  // QA crop (x330..750) of the 58% scene side. The research overview keeps its
  // V2 station layout unchanged.
  const inspector = state.sceneMode === "inspector";
  const media = state.media;
  const bands = media === "mobile" ? 5 : 7;
  const [metric, setMetric] = useState(1);
  const contours = useMemo(() => createThermalContours(SPACINGS[metric], bands), [bands, metric]);
  // V06: a machined Alloy outline makes the documented 8 mm cross-section
  // readable inside the QA crop as the slab rotates; no invented layer/value.
  const slabFrame = useMemo(() => createFrameGeometry(2.5, 0.72), []);
  useDispose(slabFrame);
  const phaseMaterial = useMemo(() => createThermalPhaseMaterial() as ThermalMaterial, []);
  const throttle = useMemo(
    () => new THREE.MeshBasicMaterial({ color: tokens.interference, transparent: true, opacity: 0.6 }),
    [],
  );
  const throttleRef = useRef<THREE.Mesh | null>(null);
  const rootRef = useRef<THREE.Group | null>(null);
  const plateRefs = useRef<Array<THREE.Mesh | null>>([]);
  const phase = useRef({ value: 0 });
  const activeWave = useRef({ value: 0 });
  const phaseMaterialRef = useRef(phaseMaterial);
  useEffect(() => {
    phaseMaterialRef.current = phaseMaterial;
  }, [phaseMaterial]);

  useDispose(contours);
  useDispose(phaseMaterial);
  useDispose(throttle);

  const selectMetric = useCallback((index: number, warning: boolean) => {
    setMetric(index);
    if (throttleRef.current) throttleRef.current.visible = warning;
    if (reduced) {
      phase.current.value = 1;
      activeWave.current.value = 0;
    } else {
      phase.current.value = 0;
      activeWave.current.value = 1;
      gsap.to(phase.current, { value: 1, duration: 0.9, ease: "power1.out", overwrite: "auto" });
      gsap.to(activeWave.current, { value: 0, duration: 0.9, delay: 0.35, overwrite: "auto" });
    }
    invalidate();
  }, [reduced, invalidate]);

  useEffect(
    () =>
      listenStationEvents("battery-thermal", {
        stage: () => undefined,
        metric: (detail) =>
          selectMetric(
            hashIndex(detail.id, SPACINGS.length),
            /throttle|45\s?°?c/i.test(detail.id + detail.label),
          ),
        clear: () => {
          if (throttleRef.current) throttleRef.current.visible = false;
          if (reduced) {
            activeWave.current.value = 0;
          } else {
            gsap.to(activeWave.current, { value: 0, duration: 0.4, overwrite: "auto" });
          }
          invalidate();
        },
      }),
    [selectMetric, reduced, invalidate],
  );

  useFrame(() => {
    phaseMaterialRef.current.uniforms.uPhase.value = phase.current.value;
    phaseMaterialRef.current.uniforms.uActive.value = activeWave.current.value;
    if (!flip) return;
    // FX-06: 180° about the cell's long axis, then documented plates separate
    // along y by <=0.06 increments. The scalar is GSAP-owned via SpecimenFlip.
    if (rootRef.current) rootRef.current.rotation.x = flip.current.rotation * Math.PI;
    for (let i = 0; i < plateRefs.current.length; i += 1) {
      const plate = plateRefs.current[i];
      const increment = inspector ? 0.028 : 0.06;
      if (plate) plate.position.y = -0.28 + i * 0.08 + (i - 3.5) * increment * flip.current.separation;
    }
  });

  const g = resources.geometries;
  const m = resources.materials;

  return (
    <group
      ref={(node) => {
        rootRef.current = node;
      }}
      rotation={[0, -0.06, 0.105]}
      position={inspector ? [1.35, 0.03, 0] : [0, 0, 0]}
      scale={inspector ? 2 : 1}
    >
      <mesh geometry={g.box} material={m.ceramicDark} position={[0, 0.38, 0]} scale={[2.8, 0.05, 1.1]} />
      <mesh geometry={g.box} material={m.ceramicDark} position={[0, -0.38, 0]} scale={[2.8, 0.05, 1.1]} />
      {PLATE_MATERIALS.map((key, index) => (
        <mesh
          key={index}
          ref={(node) => {
            plateRefs.current[index] = node;
          }}
          geometry={g.box}
          material={m[key]}
          position={[0, -0.28 + index * 0.08, 0]}
          scale={[2.5, 0.036, 1]}
        />
      ))}
      <mesh geometry={g.box} material={m.frost} position={[0, 0, 0.56]} scale={[2.5, 0.72, 0.012]} />
      <lineSegments geometry={slabFrame} material={m.etchActive} position={[0, 0, 0.6]} scale={[1, 1, 1]} />
      <lineSegments geometry={slabFrame} material={m.etchActive} position={[0, 0, -0.6]} scale={[1, 1, 1]} />

      <lineSegments geometry={contours} material={phaseMaterial} />
      <lineSegments geometry={contours} material={m.thermalBand} visible={!active} />

      {[-0.52, 0, 0.52].map((x, index) => (
        <mesh
          key={index}
          geometry={g.disc}
          material={index === metric ? m.glacier : m.alloyDark}
          position={[x, -0.66, 0.72]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[index === metric ? 0.07 : 0.055, index === metric ? 0.07 : 0.055, 0.55]}
          onClick={(event: ThreeEvent<MouseEvent>) => {
            event.stopPropagation();
            selectMetric(index, false);
          }}
        />
      ))}

      <mesh
        ref={(node) => {
          throttleRef.current = node;
        }}
        geometry={g.box}
        material={throttle}
        position={[1.28, 0.12, 0.6]}
        scale={[0.1, 0.012, 0.012]}
        visible={false}
      />
    </group>
  );
}

/* ------------------------------------------------------------------ */

function StationNode({ station, resources }: { station: StationDefinition; resources: SceneResources }) {
  const { state, setHovered, setActiveStation } = useField();
  const invalidate = useThree((s) => s.invalidate);
  const groupRef = useRef<THREE.Group>(null);
  const active =
    state.hovered === station.id || state.selected === station.id || state.activeStation === station.id;

  useEffect(() => {
    invalidate();
  }, [active, invalidate]);

  const select = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    setActiveStation(station.id);
    invalidate();
  };

  return (
    <group position={station.position} ref={groupRef}>
      {station.variant === "evidence" && <EvidenceTrace resources={resources} active={active} />}
      {station.variant === "knowledge" && <KnowledgeEngine resources={resources} active={active} />}
      {station.variant === "thermal" && (
        <SpecimenFlip>
          <ThermalField resources={resources} active={active} />
        </SpecimenFlip>
      )}

      <mesh
        geometry={resources.geometries.sphere}
        material={resources.materials.hitArea}
        scale={[1.55, 1.55, 0.9]}
        onPointerOver={(event) => {
          event.stopPropagation();
          setHovered(station.id);
          invalidate();
        }}
        onPointerOut={() => {
          setHovered(null);
          invalidate();
        }}
        onClick={select}
      />
    </group>
  );
}

/** Three genuinely different station environments arranged around the aperture. */
export function StationApparatus({ resources }: { resources: SceneResources }) {
  const { state } = useField();
  const visible = state.sceneMode === "stations" || state.sceneMode === "inspector";
  return (
    <group visible={visible}>
      {STATION_LAYOUT.map((station) => (
        <StationNode key={station.id} station={station} resources={resources} />
      ))}
    </group>
  );
}
