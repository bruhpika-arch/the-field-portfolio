"use client";

import { Fragment, useEffect, useMemo, useRef } from "react";
import { animate, stagger, type JSAnimation } from "animejs";
import { useField } from "@/components/field-provider";

type KineticTag = "span" | "p" | "h1" | "h2" | "h3";

export interface KineticTextProps {
  /** Element that owns the real, accessible string. */
  as?: KineticTag;
  text: string;
  id?: string;
  className?: string;
  /** Word units (editorial) or letter units (mono IDs / kickers). */
  mode?: "word" | "letter";
  reveal?: boolean;
  /** Delay of the first unit, in ms, so the arrival can be staged. */
  delay?: number;
  /** Wait until the block scrolls into view before revealing (default:
   *  reveal on mount, for above-the-fold arrival text). */
  inView?: boolean;
  /** Scroll-tied tracking endpoints in em. Clamped to ±0.01em of `trackFrom`. */
  trackFrom?: number;
  trackTo?: number;
  /** Scroll-tied scale endpoints; capped at 1.03. */
  scaleFrom?: number;
  scaleTo?: number;
  /** Stable hook for the FX-10 proxy layer; no layout or styling effect. */
  dataSwarm?: string;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * Interface typography animated with anime.js + CSS only (GSAP owns the scene).
 * The full string is real DOM text for assistive tech; an invisible sizer
 * reserves the widest tracking so reveals and tracking never reflow the page.
 * Reduced motion skips every timer and rAF and renders the end state directly.
 */
export function KineticText({
  as = "span",
  text,
  id,
  className,
  mode = "word",
  reveal = false,
  delay = 0,
  inView = false,
  trackFrom,
  trackTo,
  scaleFrom,
  scaleTo,
  dataSwarm,
}: KineticTextProps) {
  const { state, motionBus } = useField();
  const rootRef = useRef<HTMLSpanElement>(null);
  const inkRef = useRef<HTMLSpanElement>(null);

  const units = useMemo(
    () =>
      mode === "letter"
        ? Array.from(text)
        : text.split(/\s+/).filter((word) => word.length > 0),
    [mode, text],
  );

  const sizerTracking = useMemo(() => {
    if (trackFrom === undefined || trackTo === undefined) return undefined;
    return `${Math.max(trackFrom, trackTo)}em`;
  }, [trackFrom, trackTo]);

  // Reveal: one anime.js instance per text block. End state is the CSS default,
  // so a failed/aborted animation can never leave text hidden.
  useEffect(() => {
    const ink = inkRef.current;
    if (!ink) return;
    const elements = Array.from(
      ink.querySelectorAll<HTMLElement>(".kinetic__unit"),
    );
    const clear = () => {
      for (const element of elements) {
        element.style.removeProperty("opacity");
        element.style.removeProperty("transform");
        element.style.removeProperty("clip-path");
      }
    };

    if (!reveal || state.motion === "reduced") {
      clear();
      return;
    }

    let animation: JSAnimation | undefined;
    let frame = 0;
    let observer: IntersectionObserver | undefined;
    const play = () => {
      animation = animate(elements, {
        opacity: [0, 1],
        y: ["0.28em", "0em"],
        clipPath: ["inset(0 0 100% 0)", "inset(0 0 0 0)"],
        duration: mode === "letter" ? 260 : 420,
        delay: stagger(mode === "letter" ? 18 : 55, { start: delay }),
        ease: "outCubic",
      });
    };

    if (inView && typeof IntersectionObserver !== "undefined" && rootRef.current) {
      // Below-fold text reveals when reached, not on mount. If it is already
      // intersecting on load the observer fires immediately, matching mount.
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            play();
            observer?.disconnect();
          }
        },
        { threshold: 0.2, rootMargin: "0px 0px -8% 0px" },
      );
      observer.observe(rootRef.current);
    } else {
      frame = window.requestAnimationFrame(play);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      animation?.pause();
      clear();
    };
  }, [reveal, mode, delay, inView, state.motion, text]);

  // Scroll/energy response: read the shared signal refs, write ≤10 Hz.
  useEffect(() => {
    const root = rootRef.current;
    const ink = inkRef.current;
    if (!root || !ink) return;
    const tracked = trackFrom !== undefined && trackTo !== undefined;
    const scaled = scaleFrom !== undefined && scaleTo !== undefined;
    const reset = () => {
      ink.style.removeProperty("letter-spacing");
      root.style.removeProperty("transform");
    };
    if (!tracked && !scaled) return;
    if (state.motion === "reduced") {
      reset();
      return;
    }

    const from = trackFrom ?? 0;
    const to = trackTo ?? 0;
    const s0 = scaleFrom ?? 1;
    const s1 = scaleTo ?? 1;
    let frame = 0;
    let lastWrite = -Infinity;

    const tick = (now: number) => {
      frame = window.requestAnimationFrame(tick);
      if (now - lastWrite < 100) return;
      lastWrite = now;

      const { scrollProgress, energy } = motionBus.signals;
      const progress = clamp((scrollProgress - 0.06) / 0.94, 0, 1);

      if (tracked) {
        const wanted = from + (to - from) * progress + energy * 0.004;
        ink.style.letterSpacing = `${clamp(wanted, from - 0.01, from + 0.01).toFixed(4)}em`;
      }
      if (scaled) {
        root.style.transform = `scale(${clamp(s0 + (s1 - s0) * progress, 0.9, 1.03).toFixed(4)})`;
      }
    };

    frame = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frame);
      reset();
    };
  }, [state.motion, motionBus, trackFrom, trackTo, scaleFrom, scaleTo]);

  const Tag = as;
  // Letter units need one accessible string on the parent; word units are
  // already a normal, readable sentence, so they stay a single text node set.
  const splitForScreenReaders = mode === "letter";
  return (
    <Tag id={id} className={className} data-swarm={dataSwarm}>
      {splitForScreenReaders ? <span className="field-sr-only">{text}</span> : null}
      <span
        className="kinetic"
        ref={rootRef}
        data-mode={mode}
        aria-hidden={splitForScreenReaders ? true : undefined}
      >
        <span
          className="kinetic__sizer"
          data-sizer={text}
          style={{ letterSpacing: sizerTracking }}
        />
        <span className="kinetic__ink" ref={inkRef}>
          {units.map((unit, index) =>
            mode === "letter" ? (
              <span className="kinetic__unit" key={index}>
                {unit}
              </span>
            ) : (
              <Fragment key={index}>
                {index > 0 ? " " : null}
                <span className="kinetic__unit">{unit}</span>
              </Fragment>
            ),
          )}
        </span>
      </span>
    </Tag>
  );
}
