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

const ticks = Array.from({ length: 96 }, (_, i) => {
  const angle = (i / 96) * Math.PI * 2;
  const major = i % 8 === 0;
  const inner = major ? 296 : 304;
  const outer = major ? 322 : 313;
  return {
    x1: 400 + Math.cos(angle) * inner,
    y1: 300 + Math.sin(angle) * inner * 0.72,
    x2: 400 + Math.cos(angle) * outer,
    y2: 300 + Math.sin(angle) * outer * 0.72,
    key: i,
  };
});

const contours = Array.from({ length: 9 }, (_, i) => ({
  rx: 210 + i * 39,
  ry: 118 + i * 23,
  key: i,
}));

/**
 * Static, dependency-free stand-in for the WebGL canvas. It carries no
 * essential information — every critical fact is real DOM text elsewhere.
 */
export default function SceneFallback({ className }: { className?: string }) {
  return (
    <div className={className} style={containerStyle} data-scene-fallback="true" aria-hidden="true">
      <svg style={svgStyle} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" focusable="false">
        <defs>
          <linearGradient id="field-fallback-sheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" style={{ stopColor: "var(--alloy)", stopOpacity: 0.16 }} />
            <stop offset="50%" style={{ stopColor: "var(--glacier)", stopOpacity: 0.04 }} />
            <stop offset="100%" style={{ stopColor: "var(--interference)", stopOpacity: 0.12 }} />
          </linearGradient>
        </defs>

        <g style={{ fill: "none", stroke: "var(--glacier)", strokeOpacity: 0.16, strokeWidth: 1 }}>
          {contours.map((contour) => (
            <ellipse key={contour.key} cx="400" cy="300" rx={contour.rx} ry={contour.ry} />
          ))}
        </g>

        <g style={{ fill: "none", stroke: "var(--alloy)", strokeWidth: 1.25, strokeOpacity: 0.78 }}>
          <ellipse cx="400" cy="300" rx="310" ry="223" transform="rotate(-3 400 300)" />
          <ellipse cx="400" cy="300" rx="252" ry="181" transform="rotate(8 400 300)" strokeOpacity="0.55" />
          <ellipse cx="400" cy="300" rx="196" ry="141" transform="rotate(-11 400 300)" strokeOpacity="0.42" />
        </g>

        <g style={{ fill: "url(#field-fallback-sheen)", stroke: "var(--interference)", strokeOpacity: 0.3, strokeWidth: 1 }}>
          <ellipse cx="400" cy="300" rx="276" ry="198" transform="rotate(14 400 300)" />
          <ellipse cx="400" cy="300" rx="150" ry="108" transform="rotate(-7 400 300)" />
        </g>

        <g style={{ stroke: "var(--alloy)", strokeOpacity: 0.5, strokeWidth: 1 }}>
          {ticks.map((tick) => (
            <line key={tick.key} x1={tick.x1} y1={tick.y1} x2={tick.x2} y2={tick.y2} />
          ))}
        </g>

        <g style={{ stroke: "var(--frost)", strokeOpacity: 0.82, strokeWidth: 1.5, fill: "none" }}>
          <line x1="400" y1="220" x2="400" y2="380" />
          <circle cx="400" cy="300" r="22" />
          <circle cx="400" cy="300" r="5" style={{ fill: "var(--glacier)", stroke: "none" }} />
          <line x1="360" y1="300" x2="440" y2="300" strokeOpacity="0.4" />
        </g>

        <g style={{ fill: "var(--glacier)", fillOpacity: 0.7 }}>
          <circle cx="122" cy="182" r="5" />
          <circle cx="678" cy="164" r="5" />
          <circle cx="400" cy="520" r="5" />
        </g>
      </svg>
      <span style={visuallyHidden}>
        Aperture measurement field with three research stations: evidence provenance, knowledge engine and thermal field.
      </span>
    </div>
  );
}
