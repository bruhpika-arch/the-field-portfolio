/**
 * 2D↔3D anchor store (Swarm Construction §7). Plain mutable module in the
 * effect-bus pattern: no React state, no three.js import at module level.
 * Scene components register Object3D-like anchors; the in-canvas projector
 * writes per-frame client-space samples; DOM consumers (the Engineer
 * cursor) poll samples and lerp toward them. Samples carry a timestamp so
 * consumers can fall back to fraction anchors when the canvas is lazy or
 * the renderer is paused.
 */
export interface AnchorSample {
  /** Client-space pixels (post-projection). */
  x: number;
  y: number;
  visible: boolean;
  /** performance.now() at write time. */
  ts: number;
}

/** Minimal structural subset of THREE.Object3D the projector needs. */
export interface AnchorObject {
  getWorldPosition: (target: {
    set: (x: number, y: number, z: number) => unknown;
  }) => unknown;
}

export interface SceneAnchorStore {
  register: (id: string, object: AnchorObject | null) => void;
  writeSample: (id: string, sample: AnchorSample) => void;
  read: (id: string) => AnchorSample | null;
  objectFor: (id: string) => AnchorObject | null;
  ids: () => string[];
}

export function createSceneAnchorStore(): SceneAnchorStore {
  const objects = new Map<string, AnchorObject>();
  const samples = new Map<string, AnchorSample>();
  return {
    register(id, object) {
      if (object) objects.set(id, object);
      else {
        objects.delete(id);
        samples.delete(id);
      }
    },
    writeSample(id, sample) {
      samples.set(id, sample);
    },
    read(id) {
      return samples.get(id) ?? null;
    },
    objectFor(id) {
      return objects.get(id) ?? null;
    },
    ids() {
      return [...objects.keys()];
    },
  };
}

/** One store for the FIELD scene tree (module singleton). */
export const sceneAnchors: SceneAnchorStore = createSceneAnchorStore();

export const APERTURE_ANCHORS = {
  inner: "aperture-inner",
  core: "aperture-core",
  tip: "aperture-tip",
} as const;
