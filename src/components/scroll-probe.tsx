"use client";

import { useEffect } from "react";
import { useField } from "@/components/field-provider";

/** Maps page scroll to a clamped, reversible camera signal. */
export function ScrollProbe() {
  const { setScrollProgress } = useField();

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const range = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / range)));
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [setScrollProgress]);

  return null;
}
