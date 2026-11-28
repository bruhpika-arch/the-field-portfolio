"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import * as THREE from "three";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useField } from "@/components/field-provider";
import { sceneConfig } from "@/lib/scene-config";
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

interface StationDefinition {
  id: ProjectSlug;
  index: string;
  label: string;
  variant: "evidence" | "knowledge" | "thermal";
  position: [number, number, number];
}

/** Three spatially separated apparatuses on the research rail. */
export const STATION_LAYOUT: readonly StationDefinition[] = [
  { id: "parallm-pybamm", index: "01", label: "Evidence trace", variant: "evidence", position: [-6.4, 1.5, -1.2] },
  { id: "cheme-llm", index: "02", label: "Knowledge engine", variant: "knowledge", position: [6.4, 1.15, -1.3] },
  { id: "battery-thermal", index: "03", label: "Thermal field", variant: "thermal", position: [0, -4.3, -1.1] },
] as const;

/** World-space centre of a station, used by the camera choreography. */
export function stationOffset(id: StationId): [number, number, number] | null {
  const found = STATION_LAYOUT.find((station) => station.id === id);
  return found ? found.position : null;
}

type Vec3 = [number, number, number];

/* ------------------------------------------------------------------ *
 * 01 — EVIDENCE TRACE: fanned source sheets, routed provenance paths.  *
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
  const media = useField().state.media;
  const [stage, setStage] = useState(0);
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
  const disposables = useMemo(() => [...ruled, ...borders, ...paths], [ruled, borders, paths]);
  useDispose(disposables);

  useEffect(() => {
    invalidate();
  }, [stage, active, invalidate]);

  const g = resources.geometries;
  const m = resources.materials;

  return (
    <group>
      {/* Five offset source-document planes with abstract ruled lines. */}
      {SHEETS.map((sheet, index) => (
        <group key={sheet.seed} position={sheet.position} rotation={[-0.12, sheet.yaw, 0]}>
          <mesh geometry={g.box} material={m.sheet} scale={[sheet.width, sheet.height, 0.018]} />
          <lineSegments
            geometry={ruled[index]}
            material={index === stage ? m.etchActive : m.sheetLine}
            position={[0, 0, 0.012]}
          />
          <lineSegments geometry={borders[index]} material={m.etch} position={[0, 0, 0.013]} />
        </group>
      ))}

      {/* Routed provenance paths; only the inspected path is Glacier. */}
      {paths.map((path, index) => (
        <lineSegments key={index} geometry={path} material={index === stage ? m.pathActive : m.path} />
      ))}

      {/* Machined stage discs on a lower rail. */}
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
            setStage(index);
            invalidate();
          }}
        />
      ))}

      {/* Parameter nodes stay Alloy; they are destinations, not highlights. */}
      {PARAMETER_NODES.map((node, index) => (
        <mesh
          key={index}
          geometry={g.disc}
          material={m.alloy}
          position={node}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.052, 0.052, 0.5]}
        />
      ))}

      <SegmentMesh from={[-1.45, -1.02, 0.7]} to={[1.45, -1.02, 0.7]} thickness={0.016} geometry={g.rod} material={m.alloyDark} />
    </group>
  );
}

/* ------------------------------------------------------------------ *
 * 02 — KNOWLEDGE ENGINE: separated strata, faceted core, retrieval.    *
 * ------------------------------------------------------------------ */

const STRATA: ReadonlyArray<{ y: number; width: number; depth: number; material: keyof SceneResources["materials"] }> = [
  { y: 0.92, width: 2.5, depth: 1.65, material: "stratum0" },
  { y: 0.31, width: 2.35, depth: 1.55, material: "stratum1" },
  { y: -0.3, width: 2.2, depth: 1.45, material: "stratum2" },
  { y: -0.91, width: 2.05, depth: 1.35, material: "stratum3" },
];

function KnowledgeEngine({ resources, active }: { resources: SceneResources; active: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  const reduced = useField().state.motion === "reduced";
  const [layer, setLayer] = useState(1);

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

  const disposables = useMemo(
    () => [...borders, facetEdges, ...paths, activePathMaterial],
    [borders, facetEdges, paths, activePathMaterial],
  );
  useDispose(disposables);

  useEffect(() => {
    invalidate();
  }, [layer, active, invalidate]);

  useEffect(() => {
    const tween = gsap.fromTo(
      activePathMaterial,
      { opacity: 0.12 },
      {
        opacity: 0.92,
        duration: reduced ? sceneConfig.reducedMotionDuration : 0.9,
        ease: "power2.inOut",
        overwrite: "auto",
        onUpdate: invalidate,
        onComplete: invalidate,
      },
    );
    return () => {
      tween.kill();
    };
  }, [layer, reduced, activePathMaterial, invalidate]);

  const g = resources.geometries;
  const m = resources.materials;

  return (
    <group>
      {/* Four separated horizontal strata: Graphite → Alloy tonal steps. */}
      {STRATA.map((stratum, index) => (
        <group key={stratum.y}>
          <mesh
            geometry={g.box}
            material={m[stratum.material]}
            position={[0, stratum.y, 0]}
            scale={[stratum.width, 0.075, stratum.depth]}
            onClick={(event: ThreeEvent<MouseEvent>) => {
              event.stopPropagation();
              setLayer(index);
              invalidate();
            }}
            onPointerOver={(event: ThreeEvent<PointerEvent>) => {
              event.stopPropagation();
              setLayer(index);
              invalidate();
            }}
          />
          <lineSegments
            geometry={borders[index]}
            material={index === layer || active ? m.etchActive : m.etch}
            position={[0, stratum.y + 0.042, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
        </group>
      ))}

      {/* Faceted model core, not a sphere. */}
      <mesh geometry={g.icosa} material={m.alloyDark} position={[0, 0.02, 0.35]} scale={0.44} />
      <mesh geometry={g.icosa} material={m.ceramic} position={[0, 0.02, 0.35]} scale={0.36} />
      <lineSegments geometry={facetEdges} material={m.facetEdge} position={[0, 0.02, 0.35]} scale={0.45} />

      {/* Query node and branching retrieval paths into the core. */}
      <mesh geometry={g.disc} material={m.probe} position={[-1.25, -1.35, 0.95]} rotation={[Math.PI / 2, 0, 0]} scale={[0.07, 0.07, 0.55]} />
      {paths.map((path, index) => (
        <lineSegments
          key={index}
          geometry={path}
          material={index === layer ? activePathMaterial : m.path}
        />
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ *
 * 03 — THERMAL FIELD: pouch-cell cross-section and isotherm bands.     *
 * ------------------------------------------------------------------ */

const PLATE_MATERIALS: ReadonlyArray<keyof SceneResources["materials"]> = [
  "alloyDark", "ceramic", "stratum1", "alloy", "ceramic", "stratum1", "alloyDark", "ceramic",
];
const SPACINGS = [0.92, 1, 1.08];

function ThermalField({ resources, active }: { resources: SceneResources; active: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  const media = useField().state.media;
  const [metric, setMetric] = useState(1);
  const bands = media === "mobile" ? 5 : 7;
  const contours = useMemo(() => createThermalContours(SPACINGS[metric], bands), [metric, bands]);
  useDispose(contours);

  useEffect(() => {
    invalidate();
  }, [metric, active, invalidate]);

  const g = resources.geometries;
  const m = resources.materials;

  return (
    <group rotation={[0, -0.06, 0.105]}>
      {/* Pouch-cell cross-section: casing, separator and electrode strata. */}
      <mesh geometry={g.box} material={m.ceramicDark} position={[0, 0.38, 0]} scale={[2.8, 0.05, 1.1]} />
      <mesh geometry={g.box} material={m.ceramicDark} position={[0, -0.38, 0]} scale={[2.8, 0.05, 1.1]} />
      {PLATE_MATERIALS.map((key, index) => (
        <mesh key={index} geometry={g.box} material={m[key]} position={[0, -0.28 + index * 0.08, 0]} scale={[2.5, 0.036, 1]} />
      ))}
      <mesh geometry={g.box} material={m.frost} position={[0, 0, 0.56]} scale={[2.5, 0.72, 0.012]} />

      {/* Illustrative isotherm geometry; no numeric result is asserted here. */}
      <lineSegments geometry={contours} material={m.thermalBand} />

      {/* Three documented metric states; Glacier marks only the selected one. */}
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
            setMetric(index);
            invalidate();
          }}
        />
      ))}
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
      {station.variant === "thermal" && <ThermalField resources={resources} active={active} />}

      {/* One quiet hit volume keeps hover/selection stable across fine details. */}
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
  // The hero keeps the lower-left and right margins clear; previews belong to
  // the research index and inspector only.
  const visible = state.sceneMode === "stations" || state.sceneMode === "inspector";
  return (
    <group visible={visible}>
      {STATION_LAYOUT.map((station) => (
        <StationNode key={station.id} station={station} resources={resources} />
      ))}
    </group>
  );
}
