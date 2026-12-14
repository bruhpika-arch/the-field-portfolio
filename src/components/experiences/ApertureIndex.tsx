"use client";

import { useEffect, useId, useRef, type CSSProperties } from "react";
import { useField } from "@/components/field-provider";
import { experiences } from "@/data/experiences";
import type { ExperienceId } from "@/types";
import styles from "./experience-selector.module.css";

/** Four partial bands, each one world. Radii, offsets and rotations are
 *  deliberately unequal so the drawing reads as one machined object rather
 *  than four concentric rings. */
const ARCS: ReadonlyArray<{
  id: ExperienceId;
  start: number;
  end: number;
  radius: number;
  width: number;
  dx: number;
  dy: number;
  rotate: number;
}> = [
  { id: "field", start: 118, end: 214, radius: 196, width: 26, dx: -14, dy: 10, rotate: -7 },
  { id: "editorial", start: 238, end: 318, radius: 158, width: 20, dx: 16, dy: -8, rotate: 10 },
  { id: "terminal", start: 16, end: 76, radius: 208, width: 14, dx: 8, dy: 14, rotate: -4 },
  { id: "lab", start: 300, end: 356, radius: 126, width: 18, dx: -4, dy: -14, rotate: 18 },
];

const CENTRE = 260;
const px = (radius: number, degrees: number) => {
  const radians = (degrees * Math.PI) / 180;
  return [Math.cos(radians) * radius, Math.sin(radians) * radius] as const;
};

function bandPath(arc: (typeof ARCS)[number]): string {
  const outer = arc.radius + arc.width / 2;
  const inner = arc.radius - arc.width / 2;
  const large = arc.end - arc.start > 180 ? 1 : 0;
  const [ox1, oy1] = px(outer, arc.start);
  const [ox2, oy2] = px(outer, arc.end);
  const [ix2, iy2] = px(inner, arc.end);
  const [ix1, iy1] = px(inner, arc.start);
  return [
    `M ${ox1.toFixed(2)} ${oy1.toFixed(2)}`,
    `A ${outer} ${outer} 0 ${large} 1 ${ox2.toFixed(2)} ${oy2.toFixed(2)}`,
    `L ${ix2.toFixed(2)} ${iy2.toFixed(2)}`,
    `A ${inner} ${inner} 0 ${large} 0 ${ix1.toFixed(2)} ${iy1.toFixed(2)}`,
    "Z",
  ].join(" ");
}

/** Outer graduate ring: 72 marks, every sixth one long. */
const TICKS = Array.from({ length: 72 }, (_, index) => {
  const degrees = index * 5;
  const major = index % 6 === 0;
  const [x1, y1] = px(major ? 228 : 234, degrees);
  const [x2, y2] = px(242, degrees);
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} L ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}).join(" ");

const IRIS = Array.from({ length: 6 }, (_, index) => index * 60);

/**
 * The selector's instrument plate. It is a drawing, not a second WebGL scene:
 * four bands index the four worlds, and the active band is the only one that
 * takes the Glacier accent. Pointer tilt is bounded to 2.4° and is absent on
 * touch, reduced motion and OFF.
 */
export function ApertureIndex({ activeId }: { activeId: ExperienceId }) {
  const { state } = useField();
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const live = state.motion === "full" && !state.motionOff;
  const active = experiences.find((experience) => experience.id === activeId) ?? experiences[0];

  useEffect(() => {
    const root = rootRef.current;
    const svg = svgRef.current;
    if (!root || !svg) return;
    if (!live || state.media === "mobile") return;

    let frame = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let inside = false;

    const draw = () => {
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;
      svg.style.setProperty("--tilt-x", `${(-currentY * 2.4).toFixed(2)}deg`);
      svg.style.setProperty("--tilt-y", `${(currentX * 2.4).toFixed(2)}deg`);
      svg.style.setProperty("--shift-x", `${(currentX * 4).toFixed(2)}px`);
      svg.style.setProperty("--shift-y", `${(currentY * 3).toFixed(2)}px`);
      const settled =
        Math.abs(targetX - currentX) < 0.002 &&
        Math.abs(targetY - currentY) < 0.002;
      frame = settled ? 0 : requestAnimationFrame(draw);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const rect = root.getBoundingClientRect();
      targetX = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2));
      targetY = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2));
      if (!inside) {
        inside = true;
        root.dataset.tracking = "true";
      }
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const onLeave = () => {
      if (!inside) return;
      inside = false;
      targetX = 0;
      targetY = 0;
      root.dataset.tracking = "false";
      if (!frame) frame = requestAnimationFrame(draw);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
      if (frame) cancelAnimationFrame(frame);
      svg.style.removeProperty("--tilt-x");
      svg.style.removeProperty("--tilt-y");
      svg.style.removeProperty("--shift-x");
      svg.style.removeProperty("--shift-y");
    };
  }, [live, state.media]);

  return (
    <div
      ref={rootRef}
      className={styles.apertureIndex}
      data-live={live ? "true" : "false"}
    >
      <svg
        ref={svgRef}
        className={styles.apertureSvg}
        viewBox="0 0 520 520"
        role="img"
        aria-label={`Aperture index — ${active.title}. Four experiences arranged as partial instrument bands.`}
      >
        <defs>
          <linearGradient id={`${uid}-band`} x1="0" y1="0" x2="0.85" y2="1">
            <stop offset="0" stopColor="var(--alloy)" stopOpacity="0.36" />
            <stop offset="0.55" stopColor="var(--alloy)" stopOpacity="0.13" />
            <stop offset="1" stopColor="var(--frost)" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id={`${uid}-band-active`} x1="0" y1="0" x2="0.85" y2="1">
            <stop offset="0" stopColor="var(--glacier)" stopOpacity="0.5" />
            <stop offset="0.6" stopColor="var(--glacier)" stopOpacity="0.18" />
            <stop offset="1" stopColor="var(--frost)" stopOpacity="0.14" />
          </linearGradient>
          <radialGradient id={`${uid}-lens`} cx="0.44" cy="0.4" r="0.72">
            <stop offset="0" stopColor="var(--graphite)" />
            <stop offset="0.72" stopColor="var(--void)" />
            <stop offset="1" stopColor="var(--graphite)" />
          </radialGradient>
          <linearGradient id={`${uid}-sweep`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="var(--glacier)" stopOpacity="0" />
            <stop offset="0.75" stopColor="var(--glacier)" stopOpacity="0.32" />
            <stop offset="1" stopColor="var(--frost)" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g>
          <circle cx={CENTRE} cy={CENTRE} r="248" className={styles.guideRing} />
          {/* Tick marks are generated around the origin; centre them on the plate. */}
          <path d={TICKS} className={styles.tickPath} transform={`translate(${CENTRE} ${CENTRE})`} />

          <g className={styles.datumGroup}>
            <path d="M260 20V238M260 282V500M20 260H238M282 260H500" />
            <path d="M42 42h18M42 42v18M478 42h-18M478 42v18M42 478h18M42 478v-18M478 478h-18M478 478v-18" />
          </g>

          <g className={styles.sweepGroup} data-aperture-part="sweep" aria-hidden="true">
            <path d="M260 260 L260 26" stroke={`url(#${uid}-sweep)`} className={styles.sweepLine} />
          </g>

          {ARCS.map((arc, arcIndex) => {
            const isActive = arc.id === activeId;
            const mid = (arc.start + arc.end) / 2;
            const [bx, by] = px(arc.radius + arc.width / 2 + 19, mid);
            const experience = experiences.find((item) => item.id === arc.id);
            return (
              <g
                key={arc.id}
                transform={`translate(${CENTRE} ${CENTRE}) rotate(${arc.rotate}) translate(${arc.dx} ${arc.dy})`}
                className={styles.arcGroup}
                data-active={isActive || undefined}
                data-world={arc.id}
                data-aperture-part="band"
                style={{ "--part-order": arcIndex } as CSSProperties}
              >
                <path
                  d={bandPath(arc)}
                  className={styles.arcPath}
                  fill={isActive ? `url(#${uid}-band-active)` : `url(#${uid}-band)`}
                />
                <path d={bandPath(arc)} className={styles.arcEdge} />
                <g transform={`translate(${bx.toFixed(2)} ${by.toFixed(2)}) rotate(${-arc.rotate})`}>
                  <circle
                    r="12.5"
                    className={styles.arcBadge}
                    data-active={isActive || undefined}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    className={styles.arcBadgeText}
                    data-active={isActive || undefined}
                  >
                    {experience?.index ?? "00"}
                  </text>
                </g>
              </g>
            );
          })}

          {/* The orbit line is the only continuously moving element: a slow
              calibration trace, not a loading spinner. */}
          <g className={styles.orbitGroup} data-aperture-part="orbit" aria-hidden="true">
            <circle cx={CENTRE} cy={CENTRE} r="104" className={styles.orbit} />
            <circle cx={CENTRE} cy={CENTRE} r="104" className={styles.orbitDot} />
          </g>

          <g className={styles.probeGroup} data-aperture-part="probe" aria-hidden="true">
            <path d="M278 278 L382 350" className={styles.probeLine} />
            <circle cx="390" cy="356" r="3.4" className={styles.probeTip} />
            <ellipse cx="390" cy="356" rx="22" ry="10" transform="rotate(-14 390 356)" className={styles.contour} />
            <ellipse cx="390" cy="356" rx="37" ry="17" transform="rotate(-14 390 356)" className={styles.contour} />
            <ellipse cx="390" cy="356" rx="53" ry="24" transform="rotate(-14 390 356)" className={styles.contour} />
          </g>

          <g className={styles.lensGroup} data-aperture-part="lens">
            <circle cx={CENTRE} cy={CENTRE} r="88" className={styles.lensRing} />
            <circle cx={CENTRE} cy={CENTRE} r="76" className={styles.lensHousing} />
            <circle cx={CENTRE} cy={CENTRE} r="62" fill={`url(#${uid}-lens)`} className={styles.lensCore} />
            {IRIS.map((angle) => (
              <g key={angle} transform={`translate(${CENTRE} ${CENTRE}) rotate(${angle})`}>
                <path
                  d="M31 -8 L44 -5 A 44 44 0 0 1 44 5 L31 8 Z"
                  className={styles.irisBlade}
                />
              </g>
            ))}
            <circle cx={CENTRE} cy={CENTRE} r="31" className={styles.apertureEdge} />
            <text x={CENTRE} y={CENTRE - 2} textAnchor="middle" className={styles.lensIndex}>
              {active.index}
            </text>
            <text x={CENTRE} y={CENTRE + 22} textAnchor="middle" className={styles.lensCode}>
              {active.title.replace(/^THE /, "")}
            </text>
            <text x={CENTRE} y={CENTRE + 38} textAnchor="middle" className={styles.lensHint}>
              04 WORLDS
            </text>
          </g>

          <text x="34" y="38" className={styles.plateLabel}>
            00 / APERTURE INDEX
          </text>
          <text x="486" y="38" textAnchor="end" className={styles.plateLabel}>
            MEASUREMENT FIELD
          </text>
          <text x="34" y="492" className={styles.plateLabel}>
            REFERENCE / R 1.00
          </text>
          <text x="486" y="492" textAnchor="end" className={styles.plateLabel}>
            HBK / FIELD SYSTEM
          </text>
        </g>
      </svg>
    </div>
  );
}
