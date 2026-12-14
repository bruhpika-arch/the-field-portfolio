"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useField } from "@/components/field-provider";

type RevealTag = "div" | "section" | "span" | "li" | "article";

export interface RevealProps {
  as?: RevealTag;
  className?: string;
  /** Optional id passthrough for anchored blocks (e.g. editorial articles). */
  id?: string;
  /** Stagger delay in ms, applied once the block enters the viewport. */
  delay?: number;
  children: ReactNode;
}

/**
 * In-view reveal for editorial blocks. Base styles are always the final
 * composition; the entrance animation exists only after the block has been
 * observed in the viewport (`data-revealed`), so content is never hidden if
 * scripting fails. Reduced motion / OFF mark it revealed with no observer
 * and no animation (globals.css kills `.field-reveal` animations there).
 */
export function Reveal({ as = "div", className, id, delay = 0, children }: RevealProps) {
  const { state } = useField();
  const animated = state.motion === "full" && !state.motionOff;
  const ref = useRef<HTMLElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    // Reduced/OFF never observe: render derives `shown` from `animated`
    // directly, so no state write is needed for the static end state.
    if (!animated) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      queueMicrotask(() => setRevealed(true));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            observer.disconnect();
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [animated]);

  const Tag = as as "div";
  return (
    <Tag
      ref={ref as never}
      id={id}
      className={["field-reveal", className].filter(Boolean).join(" ")}
      data-revealed={revealed || !animated ? "true" : "false"}
      style={
        delay
          ? ({ animationDelay: `${delay}ms` } as CSSProperties)
          : undefined
      }
    >
      {children}
    </Tag>
  );
}
