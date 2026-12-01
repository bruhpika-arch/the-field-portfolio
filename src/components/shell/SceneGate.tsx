"use client";

import type { ReactNode } from "react";
import { useField } from "@/components/field-provider";

/**
 * OFF is a genuinely static site: the canvas is never mounted, while the DOM
 * around it stays complete. The scene owns no state of its own in this path.
 */
export function SceneGate({ children }: { children: ReactNode }) {
  const { state } = useField();
  return state.motionOff ? null : <>{children}</>;
}
