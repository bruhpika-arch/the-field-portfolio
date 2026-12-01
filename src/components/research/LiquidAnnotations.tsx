"use client";

import { useEffect, useRef, type FocusEvent } from "react";
import { useField } from "@/components/field-provider";
import { useAnimatedMotion } from "./effectEvents";
import styles from "./research.module.css";

export interface LiquidAnnotationItem {
  id: string;
  label: string;
  value: string;
}

export interface LiquidAnnotationsProps {
  label: string;
  items: readonly LiquidAnnotationItem[];
}

/**
 * FX-01 DOM half of the liquid reveal. Every annotation is real, documented
 * text that is already present in the data files and visible at rest; the
 * pointer lens only raises its local contrast. Touch tap-hold and keyboard
 * focus produce the same reading, so no essential fact is hover-only.
 *
 * The lens position comes from `effectBus.signals.liquid` (written once per
 * pointer event by the provider) and is mirrored to CSS custom properties at
 * most ten times per second. No React state is set per frame.
 */
export function LiquidAnnotations({ label, items }: LiquidAnnotationsProps) {
  const { effectBus } = useField();
  const animated = useAnimatedMotion();
  const hostRef = useRef<HTMLDivElement>(null);
  const pointerInside = useRef(false);
  const focused = useRef(false);
  const helpId = `liquid-help-${label.replace(/[^a-z0-9]/gi, "-").toLowerCase()}`;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (!animated) {
      host.style.setProperty("--liquid-active", "0");
      return;
    }

    let frame = 0;
    let lastWrite = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - lastWrite < 100) return;
      lastWrite = now;
      const { liquid } = effectBus.signals;
      const rect = host.getBoundingClientRect();
      const x = ((liquid.x + 1) / 2) * window.innerWidth - rect.left;
      const y = ((liquid.y + 1) / 2) * window.innerHeight - rect.top;
      host.style.setProperty("--liquid-x", `${x.toFixed(1)}px`);
      host.style.setProperty("--liquid-y", `${y.toFixed(1)}px`);
      host.style.setProperty(
        "--liquid-active",
        pointerInside.current || focused.current || liquid.strength > 0.02 ? "1" : "0",
      );
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [effectBus, animated]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !animated) return;
    let hold = 0;
    const start = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      window.clearTimeout(hold);
      hold = window.setTimeout(() => host.classList.add(styles.liquidHold), 600);
    };
    const clear = () => {
      window.clearTimeout(hold);
      host.classList.remove(styles.liquidHold);
    };
    const enter = (event: PointerEvent) => {
      pointerInside.current = event.pointerType !== "touch";
    };
    const leave = () => {
      pointerInside.current = false;
      clear();
      host.style.setProperty("--liquid-active", "0");
    };
    host.addEventListener("pointerdown", start, { passive: true });
    host.addEventListener("pointerenter", enter, { passive: true });
    host.addEventListener("pointerup", clear);
    host.addEventListener("pointercancel", clear);
    host.addEventListener("pointerleave", leave);
    return () => {
      clear();
      host.removeEventListener("pointerdown", start);
      host.removeEventListener("pointerenter", enter);
      host.removeEventListener("pointerup", clear);
      host.removeEventListener("pointercancel", clear);
      host.removeEventListener("pointerleave", leave);
    };
  }, [animated]);

  const onFocus = (event: FocusEvent<HTMLLIElement>) => {
    const host = hostRef.current;
    if (!host) return;
    focused.current = true;
    const item = event.currentTarget.getBoundingClientRect();
    const rect = host.getBoundingClientRect();
    host.style.setProperty(
      "--liquid-x",
      `${(item.left + item.width / 2 - rect.left).toFixed(1)}px`,
    );
    host.style.setProperty(
      "--liquid-y",
      `${(item.top + item.height / 2 - rect.top).toFixed(1)}px`,
    );
    host.style.setProperty("--liquid-active", "1");
  };

  const onBlur = () => {
    focused.current = false;
    hostRef.current?.style.setProperty(
      "--liquid-active",
      pointerInside.current ? "1" : "0",
    );
  };

  return (
    <div
      className={styles.liquidLayer}
      ref={hostRef}
      role="group"
      aria-label={label}
      aria-describedby={helpId}
    >
      <span className={styles.liquidLens} aria-hidden="true" />
      <p id={helpId} className={styles.srOnly}>
        Documented annotations. Focus a line, or press and hold on touch, to read it with the lens.
      </p>
      <ul className={styles.liquidList}>
        {items.map((item) => (
          <li
            key={item.id}
            className={styles.liquidItem}
            tabIndex={0}
            onFocus={onFocus}
            onBlur={onBlur}
          >
            <span className={styles.liquidItemLabel}>{item.label}</span>
            <span className={styles.liquidItemValue}>{item.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
