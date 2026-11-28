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

const visuallyHidden: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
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

const GIMBAL: ArcSpec[] = [
  { rx: 224, ry: 172, start: 20, end: 205, rotation: -6, dx: -30, dy: 14 },
  { rx: 184, ry: 144, start: 105, end: 330, rotation: 11, dx: 28, dy: -8 },
  { rx: 202, ry: 154, start: 265, end: 350, rotation: 21, dx: -10, dy: 4 },
];

const INNER: ArcSpec[] = [
  { rx: 108, ry: 84, start: 18, end: 76, rotation: -4 },
  { rx: 126, ry: 97, start: 142, end: 202, rotation: 9 },
  { rx: 142, ry: 110, start: 266, end: 324, rotation: -13 },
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

        {/* Suspended frosted measurement planes. */}
        <g style={{ fill: "var(--frost)", fillOpacity: 0.045, stroke: "var(--alloy)", strokeOpacity: 0.28, strokeWidth: 1 }}>
          <rect x="374" y="150" width="84" height="148" rx="1" transform={`rotate(-4 ${CENTRE.x} ${CENTRE.y})`} />
          <rect x="394" y="350" width="142" height="70" rx="1" transform={`rotate(-11 ${CENTRE.x} ${CENTRE.y})`} />
        </g>

        {/* Three offset partial gimbal bands with visible end caps. */}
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

        {/* Segmented inner scale and etched ticks. */}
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
      <span style={visuallyHidden}>
        Aperture measurement field with three research stations: evidence provenance, knowledge engine and thermal field.
      </span>
    </div>
  );
}
