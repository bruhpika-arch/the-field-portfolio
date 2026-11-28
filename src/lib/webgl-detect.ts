/**
 * SSR-safe WebGL capability probe.
 *
 * Ownership note: this path is listed under the manager in CONTRACTS.md but is
 * an explicitly required export of the 3D engineer contract. It is implemented
 * here because the scene entry point depends on it and it did not exist.
 */

let cached: boolean | null = null;

/** Returns true only when the current browser can create a WebGL context. */
export function hasWebGL(): boolean {
  if (cached !== null) return cached;
  if (typeof document === "undefined" || typeof window === "undefined") return false;

  try {
    const canvas = document.createElement("canvas");
    const context =
      canvas.getContext("webgl2") ??
      canvas.getContext("webgl") ??
      canvas.getContext("experimental-webgl" as "webgl");

    if (!context) {
      cached = false;
      return false;
    }

    // Release the probe context immediately so the real canvas can claim it.
    const lose = (context as WebGLRenderingContext).getExtension?.("WEBGL_lose_context");
    lose?.loseContext();
    cached = true;
    return true;
  } catch {
    cached = false;
    return false;
  }
}
