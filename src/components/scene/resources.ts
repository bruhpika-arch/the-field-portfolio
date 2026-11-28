"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { tokens } from "@/lib/tokens";

/**
 * All scene geometry and materials are allocated once per canvas and shared
 * between every object. Nothing here is created inside a render loop.
 */
export interface SceneResources {
  geometries: {
    annulus: THREE.RingGeometry;
    torus: THREE.TorusGeometry;
    sphere: THREE.SphereGeometry;
    rod: THREE.CylinderGeometry;
    cone: THREE.ConeGeometry;
    plane: THREE.PlaneGeometry;
    box: THREE.BoxGeometry;
  };
  materials: {
    titanium: THREE.MeshStandardMaterial;
    ceramic: THREE.MeshStandardMaterial;
    frost: THREE.MeshPhysicalMaterial;
    etched: THREE.MeshStandardMaterial;
    etchedActive: THREE.MeshStandardMaterial;
    interference: THREE.MeshBasicMaterial;
    probe: THREE.MeshStandardMaterial;
    lens: THREE.MeshStandardMaterial;
    etchLines: THREE.LineBasicMaterial;
    etchLinesActive: THREE.LineBasicMaterial;
    contour: THREE.LineBasicMaterial;
    contourFar: THREE.LineBasicMaterial;
    network: THREE.LineBasicMaterial;
    thermal: THREE.LineBasicMaterial;
    particles: THREE.PointsMaterial;
    hitArea: THREE.MeshBasicMaterial;
  };
}

export function createSceneResources(): SceneResources {
  const geometries = {
    annulus: new THREE.RingGeometry(0.9, 0.925, 192),
    torus: new THREE.TorusGeometry(1, 0.0035, 6, 192),
    sphere: new THREE.SphereGeometry(1, 14, 10),
    rod: new THREE.CylinderGeometry(1, 1, 1, 12),
    cone: new THREE.ConeGeometry(1, 1, 12),
    plane: new THREE.PlaneGeometry(1, 1),
    box: new THREE.BoxGeometry(1, 1, 1),
  };

  const materials = {
    titanium: new THREE.MeshStandardMaterial({
      color: tokens.alloy,
      metalness: 0.92,
      roughness: 0.34,
      side: THREE.DoubleSide,
    }),
    ceramic: new THREE.MeshStandardMaterial({
      color: tokens.graphite,
      metalness: 0.15,
      roughness: 0.86,
      side: THREE.DoubleSide,
    }),
    frost: new THREE.MeshPhysicalMaterial({
      color: tokens.frost,
      metalness: 0,
      roughness: 0.58,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    etched: new THREE.MeshStandardMaterial({
      color: tokens.glacier,
      emissive: tokens.glacier,
      emissiveIntensity: 0.08,
      metalness: 0.42,
      roughness: 0.44,
      side: THREE.DoubleSide,
    }),
    etchedActive: new THREE.MeshStandardMaterial({
      color: tokens.frost,
      emissive: tokens.glacier,
      emissiveIntensity: 0.3,
      metalness: 0.42,
      roughness: 0.36,
      side: THREE.DoubleSide,
    }),
    interference: new THREE.MeshBasicMaterial({
      color: tokens.interference,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    probe: new THREE.MeshStandardMaterial({
      color: tokens.frost,
      metalness: 0.86,
      roughness: 0.24,
    }),
    lens: new THREE.MeshStandardMaterial({
      color: tokens.glacier,
      emissive: tokens.glacier,
      emissiveIntensity: 0.42,
      metalness: 0.2,
      roughness: 0.18,
    }),
    etchLines: new THREE.LineBasicMaterial({
      color: tokens.alloy,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
    etchLinesActive: new THREE.LineBasicMaterial({
      color: tokens.frost,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    }),
    contour: new THREE.LineBasicMaterial({
      color: tokens.glacier,
      transparent: true,
      opacity: 0.17,
      depthWrite: false,
    }),
    contourFar: new THREE.LineBasicMaterial({
      color: tokens.interference,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
    }),
    network: new THREE.LineBasicMaterial({
      color: tokens.glacier,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
    thermal: new THREE.LineBasicMaterial({
      color: tokens.interference,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }),
    particles: new THREE.PointsMaterial({
      color: tokens.frost,
      size: 0.017,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.46,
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
