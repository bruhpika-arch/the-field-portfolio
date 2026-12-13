"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useField } from "@/components/field-provider";
import { hasWebGL } from "@/lib/webgl-detect";
import SceneFallback from "./SceneFallback";
import { SceneErrorBoundary } from "./SceneErrorBoundary";

/** The canvas is client-only and lazy so the surrounding DOM always renders first. */
const CanvasScene = dynamic(() => import("./CanvasScene"), {
  ssr: false,
  loading: () => <SceneFallback />,
});

export interface SceneMountProps {
  className?: string;
}

/**
 * The single scene entry point used by the rest of the application.
 * The canvas is decorative; all critical information exists as DOM text.
 */
export default function SceneMount({ className }: SceneMountProps) {
  const { state } = useField();
  const [supported, setSupported] = useState<boolean | null>(null);

  useEffect(() => {
    // OFF is a static site: never probe WebGL, never mount the canvas, never
    // start a ticker or write either bus. The fallback is aria-hidden and all
    // critical copy already lives in DOM.
    if (state.motionOff) return;
    // Deferred so the static fallback paints first and React can batch the swap.
    const frame = requestAnimationFrame(() => setSupported(hasWebGL()));
    return () => cancelAnimationFrame(frame);
  }, [state.motionOff]);

  return (
    <div
      className={className}
      // No inline position/min-height: every mount site supplies positioning
      // via its class (absolute inset-0 scenes on research/inspector, the
      // fixed home layer). An inline `position:relative; min-height:240`
      // silently overrode those classes, squeezing the research canvas into
      // a 240px in-flow band and pushing the masthead down the page.
      style={{ width: "100%", height: "100%" }}
      data-scene-mount="true"
    >
      <SceneErrorBoundary>
        {!state.motionOff && supported ? <CanvasScene /> : <SceneFallback />}
      </SceneErrorBoundary>
    </div>
  );
}
