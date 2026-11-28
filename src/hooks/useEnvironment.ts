"use client";

import { useEffect, useState } from "react";
import type { MediaMode } from "@/types";

/** Detects coarse rendering tier. SSR-safe: returns "desktop" until mounted. */
export function useMediaMode(): MediaMode {
  const [mode, setMode] = useState<MediaMode>("desktop");

  useEffect(() => {
    const evaluate = () => {
      const width = window.innerWidth;
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      if (width < 720 || (coarse && width < 900)) setMode("mobile");
      else if (width < 1100 || coarse) setMode("tablet");
      else setMode("desktop");
    };
    evaluate();
    window.addEventListener("resize", evaluate);
    return () => window.removeEventListener("resize", evaluate);
  }, []);

  return mode;
}

/** Respects the operating system reduced-motion preference. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  return reduced;
}
