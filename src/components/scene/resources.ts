"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { tokens } from "@/lib/tokens";

/**
 * One canvas-local resource set. All geometry and materials are allocated once
 * and shared by every object in the scene; nothing is created in a frame loop.
 */
export interface SceneResources {
  geometries: {
    plane: THREE.PlaneGeometry;
    box: THREE.BoxGeometry;
    rod: THREE.CylinderGeometry;
    cone: THREE.ConeGeometry;
    sphere: THREE.SphereGeometry;
    torus: THREE.TorusGeometry;
    disc: THREE.CylinderGeometry;
    drum: THREE.CylinderGeometry;
    icosa: THREE.IcosahedronGeometry;
  };
  materials: {
    alloy: THREE.MeshStandardMaterial;
    alloyDark: THREE.MeshStandardMaterial;
    ceramic: THREE.MeshStandardMaterial;
    ceramicDark: THREE.MeshStandardMaterial;
    frost: THREE.MeshStandardMaterial;
    sheet: THREE.MeshStandardMaterial;
    lens: THREE.MeshStandardMaterial;
    probe: THREE.MeshStandardMaterial;
    glacier: THREE.MeshStandardMaterial;
    stratum0: THREE.MeshStandardMaterial;
    stratum1: THREE.MeshStandardMaterial;
    stratum2: THREE.MeshStandardMaterial;
    stratum3: THREE.MeshStandardMaterial;
    etch: THREE.LineBasicMaterial;
    etchActive: THREE.LineBasicMaterial;
    sheetLine: THREE.LineBasicMaterial;
    contourVolume: THREE.LineBasicMaterial;
    volumeSamples: THREE.PointsMaterial;
    path: THREE.LineBasicMaterial;
    pathActive: THREE.LineBasicMaterial;
    thermalBand: THREE.LineBasicMaterial;
    thermalActive: THREE.LineBasicMaterial;
    facetEdge: THREE.LineBasicMaterial;
    interference: THREE.MeshBasicMaterial;
    hitArea: THREE.MeshBasicMaterial;
  };
}

const colour = (from: string, to: string, amount: number) =>
  new THREE.Color(from).lerp(new THREE.Color(to), amount);

function stratum(order: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: colour(tokens.graphite, tokens.alloy, 0.16 + order * 0.24),
    metalness: 0.42 + order * 0.09,
    roughness: 0.78 - order * 0.1,
    side: THREE.DoubleSide,
  });
}

export function createSceneResources(): SceneResources {
  const geometries = {
    plane: new THREE.PlaneGeometry(1, 1),
    box: new THREE.BoxGeometry(1, 1, 1),
    rod: new THREE.CylinderGeometry(1, 1, 1, 12),
    cone: new THREE.ConeGeometry(1, 1, 12),
    sphere: new THREE.SphereGeometry(1, 14, 10),
    torus: new THREE.TorusGeometry(1, 0.006, 6, 96),
    disc: new THREE.CylinderGeometry(1, 1, 0.12, 24),
    drum: new THREE.CylinderGeometry(1, 1, 1, 32),
    icosa: new THREE.IcosahedronGeometry(1, 0),
  };

  const materials = {
    alloy: new THREE.MeshStandardMaterial({
      color: colour(tokens.alloy, tokens.frost, 0.35),
      // No environment map in this scene: near-full metalness renders black
      // under three lights alone. 0.45 keeps a diffuse machined read with
      // flat-normal specular breaks from the key light.
      metalness: 0.45,
      roughness: 0.42,
      side: THREE.DoubleSide,
    }),
    alloyDark: new THREE.MeshStandardMaterial({
      color: colour(tokens.alloy, tokens.graphite, 0.32),
      metalness: 0.4,
      roughness: 0.5,
      side: THREE.DoubleSide,
    }),
    ceramic: new THREE.MeshStandardMaterial({
      color: colour(tokens.graphite, tokens.frost, 0.1),
      metalness: 0.06,
      roughness: 0.86,
      side: THREE.DoubleSide,
    }),
    ceramicDark: new THREE.MeshStandardMaterial({
      color: colour(tokens.graphite, tokens.void, 0.62),
      metalness: 0.04,
      roughness: 0.9,
      side: THREE.DoubleSide,
    }),
    frost: new THREE.MeshStandardMaterial({
      color: tokens.frost,
      metalness: 0,
      roughness: 0.76,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    sheet: new THREE.MeshStandardMaterial({
      color: tokens.frost,
      metalness: 0,
      roughness: 0.74,
      transparent: true,
      opacity: 0.17,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    lens: new THREE.MeshStandardMaterial({
      color: colour(tokens.graphite, tokens.void, 0.4),
      metalness: 0.1,
      roughness: 0.14,
      side: THREE.DoubleSide,
    }),
    probe: new THREE.MeshStandardMaterial({
      color: tokens.frost,
      metalness: 0.7,
      roughness: 0.27,
    }),
    glacier: new THREE.MeshStandardMaterial({
      color: tokens.glacier,
      metalness: 0.7,
      roughness: 0.28,
    }),
    stratum0: stratum(0),
    stratum1: stratum(1),
    stratum2: stratum(2),
    stratum3: stratum(3),
    etch: new THREE.LineBasicMaterial({
      color: tokens.alloy,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
    etchActive: new THREE.LineBasicMaterial({
      color: tokens.frost,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }),
    sheetLine: new THREE.LineBasicMaterial({
      color: tokens.alloy,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
    contourVolume: new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }),
    volumeSamples: new THREE.PointsMaterial({
      color: tokens.frost,
      size: 0.018,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    }),
    path: new THREE.LineBasicMaterial({
      color: tokens.alloy,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
    pathActive: new THREE.LineBasicMaterial({
      color: tokens.glacier,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
    thermalBand: new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }),
    thermalActive: new THREE.LineBasicMaterial({
      color: tokens.glacier,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
    facetEdge: new THREE.LineBasicMaterial({
      color: tokens.alloy,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    }),
    interference: new THREE.MeshBasicMaterial({
      color: tokens.interference,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
    hitArea: new THREE.MeshBasicMaterial({
      color: tokens.void,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    }),
  };

  return { geometries, materials };
}

/** Disposes every GPU resource owned by a canvas. */
export function disposeSceneResources(resources: SceneResources): void {
  Object.values(resources.geometries).forEach((geometry) => geometry.dispose());
  Object.values(resources.materials).forEach((material) => material.dispose());
}

interface Disposable {
  dispose(): void;
}

/**
 * Delayed disposal survives React StrictMode's simulated unmount/remount cycle:
 * a remount flips the alive flag before the deferred cleanup runs.
 */
export function useDispose(resource: Disposable | Disposable[]): void {
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      const items = Array.isArray(resource) ? resource : [resource];
      setTimeout(() => {
        if (!alive.current) items.forEach((item) => item.dispose());
      }, 0);
    };
  }, [resource]);
}

/** Hook used once per canvas to own the shared resource set. */
export function useSceneResources(): SceneResources {
  const resources = useMemo(() => createSceneResources(), []);
  const disposable = useMemo(
    () => ({ dispose: () => disposeSceneResources(resources) }),
    [resources],
  );
  useDispose(disposable);
  return resources;
}
