"use client";

import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { animate, type JSAnimation } from "animejs";
import { useField } from "@/components/field-provider";

type IrisTag = "span" | "div" | "h1" | "h2" | "h3";
type Blade = 0 | 1 | 2 | 3 | 4 | 5;

export interface IrisRevealProps {
  as?: IrisTag;
  /** Aperture blade index (0–5) that supplies the mask's opening angle. */
  blade?: Blade;
  /** Re-run the settle when the shared phase enters this value. */
  phase?: number;
  delay?: number;
  className?: string;
  id?: string;
  dataSwarm?: string;
  children: ReactNode;
}

/** Six points around the full box. Every blade animates to the same final
 *  polygon, so reduced/full settle at identical element rects and text. */
const FINAL_CLIP =
  "polygon(0% 0%, 100% 0%, 100% 50%, 100% 100%, 0% 100%, 0% 50%)";

const round = (n: number) => Math.round(n * 1000) / 1000;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Collapsed six-point wedge at one iris-blade angle. The outer pair sits
 *  within 12% of the centre; the remaining points are the centre itself. */
function bladeClip(blade: Blade): string {
  const angle = (blade * Math.PI) / 3 - Math.PI / 2;
  const point = (offset: number) => {
    const radius = 0.08;
    const x = 50 + Math.cos(angle + offset) * radius * 100;
    const y = 50 + Math.sin(angle + offset) * radius * 100;
    return `${round(clamp01(x / 100) * 100)}% ${round(clamp01(y / 100) * 100)}%`;
  };
  return `polygon(${point(0)}, ${point(0.09)}, 50% 50%, 50% 50%, 50% 50%, 50% 50%)`;
}

/**
 * FX-08 DOM half: a six-blade iris clip over real DOM text, animated only by
 * anime.js (CSS clip-path, never layout). The full accessible string is in the
 * document from first paint; reduced/OFF skip animation and apply the final
 * clip synchronously. GSAP never touches this property.
 */
export function IrisReveal({
  as = "span",
  blade = 0,
  phase,
  delay = 0,
  className,
  id,
  dataSwarm,
  children,
}: IrisRevealProps) {
  const { state, motionBus } = useField();
  const rootRef = useRef<HTMLElement | null>(null);
  const startClip = useMemo(() => bladeClip(blade), [blade]);
  const animated = state.motion === "full" && !state.motionOff;

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const clear = () => root.style.removeProperty("clip-path");
    if (!animated) {
      // Final clip is the CSS default: no mask and no timer in static modes.
      clear();
      return;
    }

    let animation: JSAnimation | undefined;
    let frame = 0;
    let played = false;
    let armed = phase === undefined;

    const play = () => {
      animation?.cancel();
      root.style.clipPath = startClip;
      animation = animate(root, {
        clipPath: [startClip, FINAL_CLIP],
        duration: 420,
        delay,
        ease: "outCubic",
        onComplete: clear,
      });
    };

    if (armed) play();

    if (phase !== undefined) {
      const tick = () => {
        frame = window.requestAnimationFrame(tick);
        const current = motionBus.signals.phase;
        if (current !== phase) {
          armed = true;
          return;
        }
        if (!armed) return;
        armed = false;
        played = true;
        play();
      };
      // A target phase already active on load still gets one settle.
      frame = window.requestAnimationFrame(tick);
      if (!played) play();
    }

    return () => {
      window.cancelAnimationFrame(frame);
      animation?.cancel();
      clear();
    };
  }, [animated, blade, delay, motionBus, phase, startClip]);

  const Tag = as;
  return (
    <Tag
      ref={rootRef as never}
      id={id}
      data-swarm={dataSwarm}
      className={["field-iris", className].filter(Boolean).join(" ")}
    >
      {children}
    </Tag>
  );
}
