"use client";

import type { ReactNode } from "react";
import { useField } from "@/components/field-provider";
import SceneFallback from "@/components/scene/SceneFallback";

/**
 * OFF is a genuinely static site: the canvas is never mounted, while the DOM
 * around it stays complete. The scene owns no state of its own in this path.
 * Audit F-02: OFF renders the (updated) static fallback silhouette instead
 * of a blank void; the fallback is aria-hidden decoration behind the DOM.
 */
export function SceneGate({ children }: { children: ReactNode }) {
  const { state } = useField();
  return state.motionOff ? <SceneFallback /> : <>{children}</>;
}
