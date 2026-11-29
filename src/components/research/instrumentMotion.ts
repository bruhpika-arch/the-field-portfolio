"use client";

import { useEffect, useRef } from "react";
import { useField } from "@/components/field-provider";
import type { ProjectSlug } from "@/types";

/**
 * DOM instruments stay in sync with the scene through advisory window events.
 * The DOM text is always the source of truth; the 3D agent owns the listener.
 */
export function emitStationStage(slug: ProjectSlug, id: string, label: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("field:station-stage", { detail: { slug, id, label } }),
  );
}

export function emitStationMetric(slug: ProjectSlug, id: string, label: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("field:station-metric", { detail: { slug, id, label } }),
  );
}

export function emitStationClear(slug: ProjectSlug) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("field:station-clear", { detail: { slug } }),
  );
}

/** Clear the advisory stage when an instrument leaves the document. */
export function useStationPresence(slug: ProjectSlug) {
  useEffect(() => () => emitStationClear(slug), [slug]);
}

/**
 * Energy-driven DOM effect without per-frame React state. The shared bus is
 * advanced by the scene ticker; this reads its ref in a rAF loop and writes a
 * CSS custom property to a DOM ref at most ten times per second. Reduced
 * motion writes the neutral end state once and never schedules a loop.
 */
export function useEnergySignal<T extends HTMLElement>(property = "--field-energy") {
  const ref = useRef<T>(null);
  const { motionBus, state } = useField();

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (state.motion === "reduced") {
      element.style.setProperty(property, "0");
      return;
    }

    let frame = 0;
    let lastWrite = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - lastWrite < 100) return;
      lastWrite = now;
      const target = ref.current;
      if (!target) return;
      const energy = Math.min(1, Math.max(0, motionBus.signals.energy));
      target.style.setProperty(property, energy.toFixed(3));
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [motionBus, state.motion, property]);

  return ref;
}
