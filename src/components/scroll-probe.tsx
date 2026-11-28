"use client";

import { useEffect } from "react";
import { useField } from "@/components/field-provider";

/**
 * Passive native-scroll reader. It writes high-frequency signals to the shared
 * ref-based bus and mirrors coarse progress into React at ~5 Hz only when it
 * actually changes. It never prevents default, never modifies scroll position,
 * and never changes document height.
 */
export function ScrollProbe() {
  const { motionBus, setScrollProgress } = useField();

  useEffect(() => {
    let frame = 0;
    let lastY = window.scrollY;
    let lastTime = performance.now();
    let lastPublish = 0;
    let lastPublishedProgress = -1;

    const measure = (time: number) => {
      frame = 0;
      const range = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const y = window.scrollY;
      const dt = Math.max(1, time - lastTime);
      const velocity = (y - lastY) / dt;
      lastY = y;
      lastTime = time;

      const progress = Math.min(1, Math.max(0, y / range));
      motionBus.setScroll(progress, velocity);

      if (
        time - lastPublish >= 200 &&
        Math.abs(progress - lastPublishedProgress) > 0.001
      ) {
        lastPublish = time;
        lastPublishedProgress = progress;
        setScrollProgress(progress);
      }

      frame = window.requestAnimationFrame(measure);
    };

    frame = window.requestAnimationFrame(measure);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [motionBus, setScrollProgress]);

  return null;
}
