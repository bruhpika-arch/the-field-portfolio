"use client";

import { useMemo, useRef } from "react";
import { Html } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { useField } from "@/components/field-provider";
import type { ProjectSlug, StationId } from "@/types";
import {
  createFrameGeometry,
  createIsothermGeometry,
  createProvenanceGeometry,
  provenanceNodes,
} from "./geometry";
import { useDispose, type SceneResources } from "./resources";

interface StationDefinition {
  id: ProjectSlug;
  index: string;
  label: string;
  variant: "network" | "engine" | "thermal";
  position: [number, number, number];
}

export const STATION_LAYOUT: readonly StationDefinition[] = [
  {
    id: "parallm-pybamm",
    index: "01",
    label: "Evidence provenance",
    variant: "network",
    position: [-4.15, 1.32, -0.9],
  },
  {
    id: "cheme-llm",
    index: "02",
    label: "Knowledge engine",
    variant: "engine",
    position: [4.28, 1.05, -0.7],
  },
  {
    id: "battery-thermal",
    index: "03",
    label: "Thermal field",
    variant: "thermal",
    position: [0, -2.85, -0.6],
  },
] as const;

/** Offset of a station in world space, used by the camera choreography. */
export function stationOffset(id: StationId): [number, number, number] | null {
  const found = STATION_LAYOUT.find((station) => station.id === id);
  return found ? found.position : null;
}

function NetworkVariant({ resources }: { resources: SceneResources }) {
  const nodes = useMemo(() => provenanceNodes(), []);
  const edges = useMemo(() => createProvenanceGeometry(nodes), [nodes]);
  useDispose(edges);

  return (
    <group>
      <lineSegments geometry={edges} material={resources.materials.network} />
      {nodes.map((node, i) => (
        <mesh
          key={i}
          geometry={resources.geometries.sphere}
          material={i === 0 || i === nodes.length - 1 ? resources.materials.etched : resources.materials.titanium}
          position={node}
          scale={i === 0 ? 0.055 : 0.028}
        />
      ))}
    </group>
  );
}

function EngineVariant({ resources }: { resources: SceneResources }) {
  const frames = useMemo(
    () => [createFrameGeometry(1.1, 0.9), createFrameGeometry(0.82, 0.68), createFrameGeometry(0.54, 0.46)],
    [],
  );
  useDispose(frames);

  return (
    <group>
      {[0, 1, 2].map((layer) => (
        <group key={layer} position={[0, 0, (layer - 1) * 0.16]} rotation={[0.08 * (layer - 1), 0.12 * (layer - 1), 0]}>
          <mesh geometry={resources.geometries.plane} material={resources.materials.frost} scale={[1.1, 0.9, 1]} />
          <lineSegments geometry={frames[layer]} material={resources.materials.etchLines} />
        </group>
      ))}
      <mesh
        geometry={resources.geometries.rod}
        material={resources.materials.probe}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[0.018, 0.62, 0.018]}
      />
    </group>
  );
}

function ThermalVariant({ resources }: { resources: SceneResources }) {
  const isotherms = useMemo(() => createIsothermGeometry(), []);
  useDispose(isotherms);

  return (
    <group>
      <lineSegments geometry={isotherms} material={resources.materials.thermal} />
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          geometry={resources.geometries.sphere}
          material={resources.materials.lens}
          position={[Math.cos(i * 1.7) * 0.5, Math.sin(i * 1.7) * 0.36, i * 0.015]}
          scale={0.022}
        />
      ))}
    </group>
  );
}

function StationNode({
  station,
  resources,
}: {
  station: StationDefinition;
  resources: SceneResources;
}) {
  const { state, setHovered, setActiveStation } = useField();
  const invalidate = useThree((s) => s.invalidate);
  const groupRef = useRef<THREE.Group>(null);
  const active = state.hovered === station.id || state.selected === station.id;

  useFrame(({ clock }) => {
    if (state.motion === "reduced" || !groupRef.current) return;
    groupRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.09 + station.position[0]) * 0.035;
  });

  const select = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    setActiveStation(station.id);
    invalidate();
  };

  return (
    <group position={station.position}>
      <group ref={groupRef}>
        <mesh geometry={resources.geometries.torus} material={active ? resources.materials.etchedActive : resources.materials.etched} scale={0.68} />
        <mesh
          geometry={resources.geometries.torus}
          material={resources.materials.interference}
          scale={0.79}
        />
        {station.variant === "network" && <NetworkVariant resources={resources} />}
        {station.variant === "engine" && <EngineVariant resources={resources} />}
        {station.variant === "thermal" && <ThermalVariant resources={resources} />}
      </group>

      <mesh
        geometry={resources.geometries.sphere}
        material={resources.materials.hitArea}
        scale={0.82}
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

      {(state.hovered === station.id || state.selected === station.id) && (
        <Html
          position={[0, 0.96, 0]}
          center
          pointerEvents="none"
          distanceFactor={10}
          zIndexRange={[20, 0]}
        >
          <div
            style={{
              fontFamily: "var(--font-instrument, monospace)",
              fontSize: 10,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: "var(--glacier)",
              background: "var(--graphite)",
              border: "1px solid var(--alloy)",
              padding: "4px 8px",
              whiteSpace: "nowrap",
            }}
          >
            {station.index} / {station.label}
          </div>
        </Html>
      )}
    </group>
  );
}

/** Three research-station apparatus variants arranged around the aperture. */
export function StationApparatus({ resources }: { resources: SceneResources }) {
  return (
    <group>
      {STATION_LAYOUT.map((station) => (
        <StationNode key={station.id} station={station} resources={resources} />
      ))}
    </group>
  );
}
