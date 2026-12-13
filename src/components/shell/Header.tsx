"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useField } from "@/components/field-provider";
import { site } from "@/data/site";

/** Persistent instrument header: identity at left, route index at right. */
export function Header() {
  const { state, motionBus } = useField();
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    // Read the shared energy ref in rAF, write CSS custom properties at ≤10 Hz.
    // Explicit reduced motion always writes the resting values.
    const write = (energy: number) => {
      const e = state.motion === "full" ? energy : 0;
      const boost = e > 0.5 ? ((e - 0.5) / 0.5) * 0.02 : 0;
      header.style.setProperty("--nav-track-boost", `${boost.toFixed(4)}em`);
      header.style.setProperty(
        "--nav-dot-scale",
        (1 + Math.min(e, 1) * 0.15).toFixed(3),
      );
    };

    if (state.motion === "reduced") {
      write(0);
      return;
    }

    let frame = 0;
    let lastWrite = -Infinity;
    const tick = (now: number) => {
      frame = window.requestAnimationFrame(tick);
      if (now - lastWrite < 100) return;
      lastWrite = now;
      write(motionBus.signals.energy);
    };
    frame = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frame);
      header.style.removeProperty("--nav-track-boost");
      header.style.removeProperty("--nav-dot-scale");
    };
  }, [motionBus, state.motion]);

  return (
    <header className="field-header" ref={headerRef}>
      <Link
        href="/"
        className="field-header__brand"
        aria-label="HBK / FIELD SYSTEM — open the experience selector"
      >
        <span className="field-header__mark" aria-hidden="true" />
        <span>HBK / FIELD SYSTEM</span>
      </Link>

      <nav className="field-header__nav" aria-label="Primary navigation">
        {site.nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="field-header__link"
            aria-current={state.section === item.section ? "page" : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
