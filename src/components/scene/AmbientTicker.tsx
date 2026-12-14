"use client";

import { useCallback, useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useField } from "@/components/field-provider";
import { animated } from "@/components/motion/animation-guard";
import { sceneConfig } from "@/lib/scene-config";
import type { SceneQuality } from "./quality";

/**
 * The single coordinated frame source. In FULL motion an rAF loop requests
 * frames at the tier's budget and one useFrame callback advances the shared
 * bus exactly once per rendered frame. REDUCED motion renders none of this:
 * `frameloop="demand"` stays still until a real state change invalidates it.
 * The loop pauses on document.hidden and when the canvas is occluded
 * (audit F-05): on the field route the fixed canvas element itself always
 * intersects the viewport, so occlusion is observed on the hero section
 * (`[data-swarm="hero"]`) instead — once it scrolls out, the opaque
 * traverse fully covers the canvas and the ticker stops spending frames
 * behind it. Other routes keep observing the canvas element.
 */
export function AmbientTicker({ quality }: { quality: SceneQuality }) {
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const { motionBus, effectBus, state } = useField();
  const full = animated(state);
  const active = useRef(false);

  // Only this callback advances the buses. Reading `delta` from the render
  // loop guarantees one advance per rendered frame, even if GSAP or a pointer
  // event coalesces an extra invalidate into the same frame.
  useFrame((_, delta) => {
    if (active.current) {
      motionBus.advance(delta);
      effectBus.advance(delta);
    }
  });

  const stop = useCallback(() => {
    active.current = false;
  }, []);

  useEffect(() => {
    if (!full) {
      stop();
      return;
    }

    // Software renderers cannot sustain the desktop budget; cap near 30 fps
    // so the ticker never queues more frames than SwiftShader can draw.
    const fps =
      quality === "software"
        ? 28
        : state.media === "desktop"
          ? sceneConfig.ambientTicker.desktopFps
          : sceneConfig.ambientTicker.compactFps;
    const interval = 1000 / fps;

    let raf = 0;
    let last = 0;
    let visible = !document.hidden;
    let onscreen = true;

    const tick = (now: number) => {
      raf = 0;
      if (now - last >= interval - 0.5) {
        last = now;
        invalidate();
      }
      if (visible && onscreen) raf = requestAnimationFrame(tick);
    };

    const sync = () => {
      const shouldRun = visible && onscreen;
      if (shouldRun && !raf) {
        active.current = true;
        last = performance.now();
        raf = requestAnimationFrame(tick);
      } else if (!shouldRun && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        active.current = false;
      }
    };

    const onVisibility = () => {
      visible = !document.hidden;
      sync();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((entries) => {
            onscreen = entries.length > 0 ? entries[0].isIntersecting : true;
            sync();
          });
    // Fixed canvases never leave the viewport by themselves; the hero
    // section leaving it is the real "traverse covers the canvas" signal.
    const occlusionTarget =
      document.querySelector('[data-swarm="hero"]') ?? gl.domElement;
    observer?.observe(occlusionTarget);

    sync();
    return () => {
      if (raf) cancelAnimationFrame(raf);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      stop();
    };
  }, [full, quality, state.media, gl, invalidate, stop]);

  return null;
}
