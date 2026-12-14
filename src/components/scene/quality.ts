"use client";

import type * as THREE from "three";
import { probeWebGL } from "@/lib/webgl-detect";

export type SceneQuality = "full" | "software";

/**
 * Software renderers (SwiftShader in CI) pay per fragment. A sub-1 DPR keeps
 * the one FE-01 pass and the effects measurable while restoring the frame
 * budget; hardware tiers keep `sceneConfig.dpr` untouched.
 */
export const SOFTWARE_DPR = 0.85;

/**
 * Identifies software WebGL implementations (SwiftShader, llvmpipe, softpipe,
 * Mesa's offscreen renderer, WARP). Hardware GPUs keep the full tier.
 * `WEBGL_debug_renderer_info` is the primary signal; the generic RENDERER
 * string is a fallback for browsers that hide the unmasked extension.
 */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|mesa offscreen|basic render|warp/i;

function classify(context: WebGLRenderingContext | WebGL2RenderingContext): SceneQuality {
  const extension = context.getExtension("WEBGL_debug_renderer_info");
  const unmasked = extension
    ? String(context.getParameter(extension.UNMASKED_RENDERER_WEBGL) ?? "")
    : "";
  const masked = String(context.getParameter(context.RENDERER) ?? "");
  return SOFTWARE.test(`${unmasked} ${masked}`) ? "software" : "full";
}

export function detectSoftwareRenderer(renderer: THREE.WebGLRenderer): SceneQuality {
  try {
    return classify(renderer.getContext());
  } catch {
    // A hidden or lost context is not proof of a software renderer.
    return "full";
  }
}

/**
 * Pre-Canvas quality tier so DPR and antialias can be chosen before context
 * creation. Consumes the ONE cached probe in `lib/webgl-detect` (audit
 * F-05): no second throwaway context is created here.
 */
export function detectSoftwareWebGL(): SceneQuality {
  return probeWebGL().software ? "software" : "full";
}
