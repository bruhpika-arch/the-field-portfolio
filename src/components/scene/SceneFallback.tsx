"use client";

import type { CSSProperties } from "react";

const containerStyle: CSSProperties = {
  position: "relative",
  width: "100%",
  height: "100%",
  minHeight: 240,
  overflow: "hidden",
  background: "var(--void)",
  isolation: "isolate",
};

const svgStyle: CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  display: "block",
};

const DEG = Math.PI / 180;
/** Quantise computed SVG numbers so SSR and client serialise identically. */
const q = (value: number) => Math.round(value * 100) / 100;
const CENTRE = { x: 470, y: 288 };
const TIP = { x: 548, y: 338 };

interface ArcSpec {
  rx: number;
  ry: number;
  start: number;
  end: number;
  rotation: number;
  dx?: number;
  dy?: number;
}

function pointOnArc(arc: ArcSpec, degrees: number): { x: number; y: number } {
  const angle = degrees * DEG;
  const rotation = arc.rotation * DEG;
  const localX = Math.cos(angle) * arc.rx;
  const localY = Math.sin(angle) * arc.ry;
  return {
    x: CENTRE.x + (arc.dx ?? 0) + localX * Math.cos(rotation) - localY * Math.sin(rotation),
    y: CENTRE.y + (arc.dy ?? 0) + localX * Math.sin(rotation) + localY * Math.cos(rotation),
  };
}

/** Deterministic SVG arc path; sweeps are deliberately shorter than 360°. */
function arcPath(arc: ArcSpec): string {
  const from = pointOnArc(arc, arc.start);
  const to = pointOnArc(arc, arc.end);
  const large = Math.abs(arc.end - arc.start) > 180 ? 1 : 0;
  return `M ${from.x.toFixed(2)} ${from.y.toFixed(2)} A ${arc.rx} ${arc.ry} ${arc.rotation} ${large} 1 ${to.x.toFixed(2)} ${to.y.toFixed(2)}`;
}

// Mirrors the current ApertureAssembly constants (audit F-02): exactly two
// gimbal bands (r2.3 arcs 35°–185° offset upper-left; r1.88 arcs 170°–300°
// offset lower-right) — the former third band and the three inner arcs are
// gone, as are the frosted measurement planes (removed from the 3D scene).
const GIMBAL: ArcSpec[] = [
  { rx: 224, ry: 172, start: 35, end: 185, rotation: -6, dx: -30, dy: 14 },
  { rx: 184, ry: 144, start: 170, end: 300, rotation: 11, dx: 28, dy: -8 },
];

// One inner scale ring (r1.58, arcs 24°–216°) with its etched ticks.
const INNER: ArcSpec[] = [
  { rx: 154, ry: 118, start: 24, end: 216, rotation: -4 },
];

// Precomputed once from fixed trigonometry — identical on server and client.
const TICKS = INNER.flatMap((arc, arcIndex) => {
  const marks: Array<{ key: string; x1: number; y1: number; x2: number; y2: number; major: boolean }> = [];
  for (let degrees = Math.ceil(arc.start / 5) * 5; degrees <= arc.end && marks.length + arcIndex * 14 < 72; degrees += 5) {
    const major = Math.round(degrees / 5) % 6 === 0;
    const inner = pointOnArc({ ...arc, rx: arc.rx, ry: arc.ry }, degrees);
    const outer = pointOnArc({ ...arc, rx: arc.rx + (major ? 9 : 4), ry: arc.ry + (major ? 7 : 3) }, degrees);
    marks.push({
      key: `${arcIndex}-${degrees}`,
      x1: q(inner.x),
      y1: q(inner.y),
      x2: q(outer.x),
      y2: q(outer.y),
      major,
    });
  }
  return marks;
});

const CONTOURS = Array.from({ length: 6 }, (_, index) => ({
  key: index,
  rx: 26 + index * 15,
  ry: 18 + index * 11,
  opacity: 0.42 - index * 0.055,
}));

/**
 * Static, dependency-free stand-in for the WebGL canvas. Its silhouette mirrors
 * the Aperture Assembly; all values are deterministic, so hydration is stable.
 * No essential information lives here — critical facts are DOM text elsewhere.
 */
export default function SceneFallback({ className }: { className?: string }) {
  return (
    <div className={className} style={containerStyle} data-scene-fallback="true" aria-hidden="true">
      <svg style={svgStyle} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" focusable="false">
        <defs>
          <clipPath id="field-fallback-volume">
            <ellipse cx={TIP.x} cy={TIP.y} rx="112" ry="80" />
          </clipPath>
        </defs>

        {/* Localized measurement volume: fades out near the ellipsoid edge. */}
        <g clipPath="url(#field-fallback-volume)" style={{ fill: "none", stroke: "var(--alloy)", strokeWidth: 1 }}>
          {CONTOURS.map((contour) => (
            <ellipse
              key={contour.key}
              cx={TIP.x}
              cy={TIP.y}
              rx={contour.rx}
              ry={contour.ry}
              strokeOpacity={Math.max(0.04, contour.opacity)}
            />
          ))}
        </g>

        {/* Two offset partial gimbal bands with visible end caps. */}
        <g style={{ fill: "none", stroke: "var(--alloy)", strokeWidth: 10, strokeLinecap: "butt", strokeOpacity: 0.78 }}>
          {GIMBAL.map((arc, index) => (
            <path key={index} d={arcPath(arc)} strokeOpacity={index === 1 ? 0.58 : 0.78} />
          ))}
        </g>
        <g style={{ fill: "none", stroke: "var(--frost)", strokeWidth: 1, strokeOpacity: 0.38 }}>
          {GIMBAL.map((arc, index) => (
            <path key={index} d={arcPath(arc)} />
          ))}
        </g>

        {/* Single inner scale ring and its etched ticks. */}
        <g style={{ fill: "none", stroke: "var(--alloy)", strokeWidth: 5, strokeOpacity: 0.5 }}>
          {INNER.map((arc, index) => (
            <path key={index} d={arcPath(arc)} />
          ))}
        </g>
        <g style={{ stroke: "var(--alloy)", strokeOpacity: 0.46, strokeWidth: 1 }}>
          {TICKS.map((tick) => (
            <line key={tick.key} x1={tick.x1} y1={tick.y1} x2={tick.x2} y2={tick.y2} strokeOpacity={tick.major ? 0.6 : 0.3} />
          ))}
        </g>

        {/* Unequal truss members and the dark ceramic core. */}
        <g style={{ stroke: "var(--alloy)", strokeOpacity: 0.62, strokeWidth: 2 }}>
          <line x1="360" y1="176" x2={CENTRE.x} y2={CENTRE.y} />
          <line x1="611" y1="204" x2={CENTRE.x} y2={CENTRE.y} />
          <line x1="356" y1="404" x2={CENTRE.x} y2={CENTRE.y} />
          <line x1="572" y1="430" x2={CENTRE.x} y2={CENTRE.y} />
        </g>
        <g style={{ fill: "var(--graphite)", stroke: "var(--alloy)", strokeOpacity: 0.62, strokeWidth: 1 }}>
          <ellipse cx={CENTRE.x} cy={CENTRE.y} rx="42" ry="35" />
        </g>
        <g style={{ fill: "none", stroke: "var(--frost)", strokeOpacity: 0.72, strokeWidth: 2 }}>
          <line x1={CENTRE.x} y1={CENTRE.y} x2={TIP.x} y2={TIP.y} />
          <circle cx={CENTRE.x} cy={CENTRE.y} r="24" />
        </g>
        <g style={{ fill: "var(--glacier)" }}>
          <circle cx={TIP.x} cy={TIP.y} r="3.5" />
        </g>
      </svg>
    </div>
  );
}
