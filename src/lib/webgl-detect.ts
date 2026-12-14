/**
 * SSR-safe WebGL capability probe — the single shared pre-Canvas probe
 * (audit F-05: formerly there were two throwaway contexts, one here and
 * one in `scene/quality.ts`). The first client probe creates exactly one
 * throwaway context, classifies it (supported? software renderer?), loses
 * it immediately so the real canvas can claim a context, and caches the
 * result for every later consumer in this browsing session.
 */

export interface WebGLProbe {
  supported: boolean;
  /** True when the probe context reports a software renderer (SwiftShader…). */
  software: boolean;
}

let cached: WebGLProbe | null = null;

const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|mesa offscreen|basic render|warp/i;

function classifySoftware(
  context: WebGLRenderingContext | WebGL2RenderingContext,
): boolean {
  try {
    const extension = context.getExtension("WEBGL_debug_renderer_info");
    const unmasked = extension
      ? String(context.getParameter(extension.UNMASKED_RENDERER_WEBGL) ?? "")
      : "";
    const masked = String(context.getParameter(context.RENDERER) ?? "");
    return SOFTWARE.test(`${unmasked} ${masked}`);
  } catch {
    // A hidden or lost context is not proof of a software renderer.
    return false;
  }
}

/**
 * The one cached probe. Server-side calls report unsupported WITHOUT
 * caching, so a later client call can still probe for real.
 */
export function probeWebGL(): WebGLProbe {
  if (cached !== null) return cached;
  if (typeof document === "undefined" || typeof window === "undefined") {
    return { supported: false, software: false };
  }

  try {
    const canvas = document.createElement("canvas");
    const context =
      canvas.getContext("webgl2") ??
      canvas.getContext("webgl") ??
      canvas.getContext("experimental-webgl" as "webgl");

    if (!context) {
      cached = { supported: false, software: false };
      return cached;
    }

    const software = classifySoftware(context);
    // Release the probe context immediately so the real canvas can claim it.
    const lose = (context as WebGLRenderingContext).getExtension?.("WEBGL_lose_context");
    lose?.loseContext();
    cached = { supported: true, software };
    return cached;
  } catch {
    cached = { supported: false, software: false };
    return cached;
  }
}

/** Returns true only when the current browser can create a WebGL context. */
export function hasWebGL(): boolean {
  return probeWebGL().supported;
}
