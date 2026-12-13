"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { useField } from "@/components/field-provider";
import { FIELD_PATH, SWARM_SEEN_KEY } from "@/lib/swarm-shared";
import { sceneAnchors, APERTURE_ANCHORS } from "@/lib/scene-anchors";
import { dispatchEffect } from "@/components/motion/effects-gate";
import type { SwarmAgentId } from "@/types";

const SEEN_KEY = SWARM_SEEN_KEY;
/** Desktop choreography length (s). Mobile compresses by TIME_SCALE. */
const TOTAL_S = 6.8;
const TIME_SCALE_MOBILE = 0.72;
interface AgentCfg {
  id: SwarmAgentId;
  label: string;
  role: string;
  at: number;
  /** Palette-only identity (glyph + label carry the rest of the identity). */
  color: string;
  tilt: number;
}

const AGENTS: ReadonlyArray<AgentCfg> = [
  { id: "structure", label: "ARCHITECT", role: "LAYOUT / GUIDES", at: 0.35, color: "#91beb4", tilt: -8 },
  { id: "data", label: "DATA", role: "SCALE / ANNOTATIONS", at: 1.1, color: "#a9b9bc", tilt: 6 },
  { id: "type", label: "TYPOGRAPHER", role: "TYPE / TRACKING", at: 1.9, color: "#e6eceb", tilt: -4 },
  { id: "cartographer", label: "CARTOGRAPHER", role: "CONTOUR / GRID", at: 2.8, color: "#a9b9bc", tilt: 10 },
  { id: "geometry", label: "ENGINEER", role: "APERTURE / ASSEMBLY", at: 3.7, color: "#89849F", tilt: -12 },
  { id: "signal", label: "MATERIAL", role: "PROBE / ETCH", at: 4.9, color: "#e6eceb", tilt: 5 },
  { id: "research", label: "NAVIGATOR", role: "ROUTE / CTA", at: 5.3, color: "#91beb4", tilt: -6 },
  { id: "supervisor", label: "SUPERVISOR", role: "ALIGNMENT / HANDOVER", at: 5.7, color: "#89849F", tilt: 0 },
];

const MOBILE_AGENTS: ReadonlyArray<SwarmAgentId> = [
  "structure",
  "type",
  "geometry",
  "supervisor",
];

const CAMERA_KEYS = new Set([
  "Tab",
  "Home",
  "End",
  "PageUp",
  "PageDown",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  " ",
  "Spacebar",
]);
const EDITABLE =
  'input, textarea, select, [contenteditable="true"], [role="textbox"]';
const INTERACTIVE =
  'a[href], button, input, textarea, select, [contenteditable="true"]';

const SVG_NS = "http://www.w3.org/2000/svg";
const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

// Deferred so a StrictMode double-effect or a media-only rerun cancels it on
// the immediately following mount, while a real unmount (route change) still
// settles the flag. Module scope survives ref resets between simulated mounts.
let pendingExitFlag: number | null = null;
function cancelPendingExitFlag() {
  if (pendingExitFlag !== null) {
    window.clearTimeout(pendingExitFlag);
    pendingExitFlag = null;
  }
}
function scheduleExitFlag(persist: () => void) {
  if (pendingExitFlag !== null) return;
  pendingExitFlag = window.setTimeout(() => {
    pendingExitFlag = null;
    persist();
  }, 0);
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  fs: number;
}

interface ShapeMeta {
  el: SVGElement;
  agent: SwarmAgentId;
  kind: "stroke" | "fade";
  len: number;
  /** Extra seconds after the agent's strike time (multi-stop agents). */
  late: number;
}

function cssPx(name: string, fallback: number): number {
  const parsed = Number.parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue(name),
  );
  return Number.isFinite(parsed) ? parsed : fallback;
}

/** Distinct glyph per agent (Swarm Construction §3 visual identities). */
function AgentGlyph({ id }: { id: SwarmAgentId }) {
  const common = {
    className: "field-swarm__cursor-arrow",
    viewBox: "0 0 24 28",
    "aria-hidden": true,
    focusable: false,
  } as const;
  switch (id) {
    case "structure":
      return (
        <svg {...common}>
          <path d="M4 2 L21 13 L12 15 L15 24 L11 26 L8 17 L4 22 Z" />
          <circle cx="17" cy="8" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case "data":
      return (
        <svg {...common}>
          <path d="M4 2 L21 13 L12 15 L15 24 L11 26 L8 17 L4 22 Z" />
          <path d="M20 6v4M22 9H18" stroke="currentColor" strokeWidth="1.4" fill="none" />
        </svg>
      );
    case "type":
      return (
        <svg {...common}>
          <path d="M4 2 L21 13 L12 15 L15 24 L11 26 L8 17 L4 22 Z" />
          <path d="M14 22h9M16 25h7" stroke="currentColor" strokeWidth="1.3" fill="none" />
        </svg>
      );
    case "geometry":
      return (
        <svg {...common}>
          <path d="M4 2 L21 13 L12 15 L15 24 L11 26 L8 17 L4 22 Z" />
          <path d="M17 4h5v5M22 19v5h-5M7 24H2v-5" stroke="currentColor" strokeWidth="1.3" fill="none" />
        </svg>
      );
    case "cartographer":
      return (
        <svg {...common}>
          <circle cx="12" cy="14" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 2v6M12 20v6M2 14h6M16 14h6" stroke="currentColor" strokeWidth="1.6" fill="none" />
          <circle cx="12" cy="14" r="1.6" />
        </svg>
      );
    case "signal":
      return (
        <svg {...common}>
          <rect x="6" y="6" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 1v5M12 22v5M1 12h5M18 12h5" stroke="currentColor" strokeWidth="1.4" fill="none" />
          <path d="M9 9l6 6M15 9l-6 6" stroke="currentColor" strokeWidth="1" fill="none" />
        </svg>
      );
    case "research":
      return (
        <svg {...common}>
          <path d="M12 2 L22 24 L12 19 L2 24 Z" />
          <circle cx="12" cy="14" r="1.8" fill="var(--void)" />
        </svg>
      );
    case "supervisor":
      return (
        <svg {...common} className="field-swarm__cursor-arrow field-swarm__cursor-arrow--large">
          <path d="M4 2 L21 13 L12 15 L15 24 L11 26 L8 17 L4 22 Z" />
          <circle cx="17" cy="8" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="17" cy="8" r="1.4" />
        </svg>
      );
  }
}

/**
 * FX-10 / Swarm Construction. Eight cursor agents physically travel to the
 * elements they construct: each route has an entry glide, an anticipation
 * pullback, an overshoot strike, a dwell while its proxy strokes draw, then
 * an exit. Proxies are aria-hidden SVG over the already-rendered DOM (the
 * DOM is the source of truth at every instant). The Engineer connects to
 * the live projected aperture anchor and fires the existing iris beat; the
 * GSAP 3D arrival is gated onto this timeline (see scene/arrival.tsx).
 * Reduced/OFF never create a timeline.
 */
export function SwarmConstruction() {
  const { state, effectBus } = useField();
  const pathname = usePathname();
  const svgRef = useRef<SVGSVGElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const shapesRef = useRef<ShapeMeta[]>([]);
  const groupsRef = useRef<SVGElement[]>([]);
  const chipRefs = useRef<Partial<Record<SwarmAgentId, HTMLDivElement | null>>>({});
  const engineerCoordsRef = useRef<HTMLSpanElement>(null);
  const finishedRef = useRef(false);
  const activeAgentRef = useRef(0);
  const engineerConnectedRef = useRef(false);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [running, setRunning] = useState(false);
  const [activeAgent, setActiveAgent] = useState(0);
  const [runKey, setRunKey] = useState(0);
  const [showReplay, setShowReplay] = useState(false);

  const staticMode = state.motion === "reduced" || state.motionOff;
  const eligible = pathname === FIELD_PATH && !staticMode;
  const mobile = state.media !== "desktop";
  const includedAgents = AGENTS.filter(
    (agent) => !mobile || MOBILE_AGENTS.includes(agent.id),
  );

  const dispatch = useCallback(
    (action: "start" | "end" | "replay", value?: number) => {
      dispatchEffect("swarm", action, value);
    },
    [],
  );

  const persistSeen = useCallback(() => {
    try {
      window.localStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Storage can be blocked; the settled DOM still never replays.
    }
  }, []);

  const clearProxies = useCallback(() => {
    timelineRef.current?.kill();
    timelineRef.current = null;
    const svg = svgRef.current;
    if (svg) svg.replaceChildren();
    shapesRef.current = [];
    groupsRef.current = [];
    engineerConnectedRef.current = false;
    for (const chip of Object.values(chipRefs.current)) {
      if (chip) chip.style.opacity = "0";
    }
    if (rootRef.current) rootRef.current.hidden = true;
  }, []);

  const finish = useCallback(
    (persist: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      clearProxies();
      setRunning(false);
      setShowReplay(true);
      effectBus.setSwarmProgress(1);
      effectBus.activate(null);
      dispatch("end", 1);
      if (persist) persistSeen();
    },
    [clearProxies, dispatch, effectBus, persistSeen],
  );

  useEffect(() => {
    // A new mount cancels any flag scheduled by the previous cleanup.
    cancelPendingExitFlag();
    if (pathname !== FIELD_PATH) return;
    if (staticMode) {
      // Reduced/OFF never create a timeline: the settled state is immediate.
      persistSeen();
      effectBus.setSwarmProgress(1);
      return;
    }

    let seen = false;
    try {
      seen = window.localStorage.getItem(SEEN_KEY) === "1";
    } catch {
      seen = false;
    }
    if (seen && runKey === 0) {
      effectBus.setSwarmProgress(1);
      queueMicrotask(() => {
        setSlot(document.getElementById("field-calibration-slot"));
        setShowReplay(true);
      });
      return;
    }

    // Deferred so React does not cascade a synchronous render from this effect.
    queueMicrotask(() => setSlot(document.getElementById("field-calibration-slot")));
    const svg = svgRef.current;
    const root = rootRef.current;
    if (!svg || !root) return;
    root.hidden = false;
    finishedRef.current = false;
    engineerConnectedRef.current = false;
    setRunning(true);
    setShowReplay(false);
    effectBus.setSwarmProgress(0);
    effectBus.activate("swarm");
    dispatch(runKey > 0 ? "replay" : "start", 0);

    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const header = cssPx("--field-header-height", 56);
    const rail = cssPx("--field-rail-height", 52);
    const viewWidth = () => window.innerWidth;
    const viewHeight = () => Math.max(240, window.innerHeight - header - rail);
    const syncViewBox = () =>
      svg.setAttribute("viewBox", `0 0 ${viewWidth()} ${viewHeight()}`);
    syncViewBox();
    const T = mobile ? TIME_SCALE_MOBILE : 1;
    const includedHere = AGENTS.filter(
      (agent) => !mobile || MOBILE_AGENTS.includes(agent.id),
    );
    const totalS = TOTAL_S * T;

    const boxOf = (selector: string): Box | null => {
      const target = document.querySelector(selector);
      if (!target) return null;
      const rect = target.getBoundingClientRect();
      const fs = Number.parseFloat(getComputedStyle(target).fontSize) || 16;
      return {
        x: rect.left,
        y: rect.top - header,
        w: rect.width,
        h: rect.height,
        fs,
      };
    };

    const included = new Set(includedHere.map((a) => a.id));

    const make = <T extends SVGElement>(
      tag: string,
      agent: SwarmAgentId,
      kind: "stroke" | "fade",
      late = 0,
    ): T | null => {
      if (!included.has(agent)) return null;
      const element = document.createElementNS(SVG_NS, tag) as T;
      element.setAttribute("data-agent", agent);
      element.setAttribute("vector-effect", "non-scaling-stroke");
      svg.appendChild(element);
      shapesRef.current.push({ el: element, agent, kind, len: 0, late });
      return element;
    };

    const dashed = (meta: ShapeMeta, opacity = 0) => {
      const element = meta.el as unknown as SVGGeometryElement;
      let length = 0;
      try {
        length =
          typeof element.getTotalLength === "function"
            ? element.getTotalLength()
            : 0;
      } catch {
        length = 0;
      }
      if (!length) {
        element.setAttribute("pathLength", "100");
        length = 100;
      }
      element.setAttribute("stroke-dasharray", `${Math.ceil(length)}`);
      element.setAttribute("stroke-dashoffset", `${Math.ceil(length)}`);
      element.style.opacity = String(opacity);
      meta.len = length;
    };

    const line = (
      agent: SwarmAgentId,
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      late = 0,
    ) => {
      const el = make<SVGLineElement>("line", agent, "stroke", late);
      if (!el) return;
      el.setAttribute("x1", String(x1));
      el.setAttribute("x2", String(x2));
      el.setAttribute("y1", String(y1));
      el.setAttribute("y2", String(y2));
      const meta = shapesRef.current[shapesRef.current.length - 1];
      if (meta) dashed(meta);
    };

    const build = () => {
      svg.replaceChildren();
      shapesRef.current = [];
      syncViewBox();

      const label = boxOf('[data-swarm="label"]');
      const scale = boxOf('[data-swarm="scale"]');
      const scene = boxOf('[data-swarm="scene"]');
      const cta = boxOf('[data-swarm="cta"]');
      const annotations = boxOf('[data-swarm="annotations"]');
      const cx = scene ? scene.x + scene.w * 0.58 : viewWidth() * 0.58;
      const cy = scene ? scene.y + scene.h * 0.46 : viewHeight() * 0.46;
      const rx = scene ? Math.min(scene.w * 0.3, scene.h * 0.48) : 180;
      const ry = rx * 0.78;

      // ACT 00 — calibration crosses at the frame corners + centre marker.
      if (label) {
        const corners: Array<readonly [number, number]> = [
          [label.x - 18, label.y - 18],
          [label.x + label.w + 18, label.y - 18],
          [label.x - 18, label.y + label.h + 18],
          [label.x + label.w + 18, label.y + label.h + 18],
        ];
        corners.forEach(([x, y], i) => {
          const el = make<SVGPathElement>("path", "structure", "fade", i * 0.06);
          if (!el) return;
          el.setAttribute("d", "M-5 0H5M0 -5V5");
          el.setAttribute("transform", `translate(${x} ${y})`);
          el.style.opacity = "0";
        });
      }
      if (scene) {
        const marker = make<SVGCircleElement>("circle", "structure", "fade");
        if (marker) {
          marker.setAttribute("cx", String(cx));
          marker.setAttribute("cy", String(cy));
          marker.setAttribute("r", "6");
          marker.style.opacity = "0";
        }
      }

      // ARCHITECT — frame rect + scale rules (2 strokes desktop rule).
      if (label) {
        const frame = make<SVGRectElement>("rect", "structure", "stroke");
        if (frame) {
          frame.setAttribute("x", String(label.x - 8));
          frame.setAttribute("y", String(label.y - 8));
          frame.setAttribute("width", String(label.w + 16));
          frame.setAttribute("height", String(label.h + 16));
          dashed(shapesRef.current[shapesRef.current.length - 1]);
        }
      }
      if (scale) {
        line("structure", scale.x - 4, scale.y - 6, scale.x + 76, scale.y - 6);
        if (!mobile) {
          line(
            "structure",
            scale.x - 4,
            scale.y - 6,
            scale.x - 4,
            scale.y + scale.h + 6,
            0.12,
          );
        }
      }

      // DATA — indexed ticks on the real scale; numerals are real DOM.
      if (scale) {
        const tickCount = mobile ? 5 : 9;
        for (let i = 0; i < tickCount; i += 1) {
          const y = scale.y + (scale.h * i) / (tickCount - 1);
          const major = i % 2 === 0;
          line("data", scale.x - 4, y, scale.x + (major ? 28 : 12), y);
        }
      }
      // DATA second stop — annotation cluster frame.
      if (annotations) {
        const el = make<SVGRectElement>("rect", "data", "stroke", 0.95);
        if (el) {
          el.setAttribute("x", String(annotations.x - 6));
          el.setAttribute("y", String(annotations.y - 6));
          el.setAttribute("width", String(annotations.w + 12));
          el.setAttribute("height", String(annotations.h + 12));
          dashed(shapesRef.current[shapesRef.current.length - 1]);
        }
      }

      // TYPOGRAPHER — one underline per visual line of each text block.
      for (const selector of [
        '[data-swarm="kicker"]',
        '[data-swarm="name"]',
        '[data-swarm="discipline"]',
      ]) {
        const block = boxOf(selector);
        if (!block) continue;
        const lines = clamp(Math.round(block.h / (block.fs * 1.08)), 1, 3);
        for (let i = 0; i < lines; i += 1) {
          const y = block.y + ((i + 1) / lines) * block.h - 2;
          line("type", block.x, y, block.x + block.w, y, i * 0.14);
        }
      }

      // CARTOGRAPHER — perimeter ticks at ellipse points + baseline.
      if (scene) {
        const points: Array<readonly [number, number]> = [
          [cx - rx, cy],
          [cx, cy - ry],
          [cx + rx * 0.72, cy + ry * 0.55],
        ];
        points.forEach(([x, y], i) => {
          line("cartographer", x - 11, y, x + 11, y, i * 0.5);
          line("cartographer", x, y - 11, x, y + 11, i * 0.5 + 0.08);
        });
        line(
          "cartographer",
          scene.x + 20,
          scene.y + scene.h - 14,
          scene.x + scene.w - 20,
          scene.y + scene.h - 14,
          1.5,
        );
      }

      // ENGINEER — three partial aperture arcs (lead; fade as bands seat).
      if (scene) {
        const sweeps: ReadonlyArray<readonly [number, number]> = [
          [20, 205],
          [105, 330],
          [265, 350],
        ];
        sweeps.slice(0, mobile ? 2 : 3).forEach(([from, to], index) => {
          const arc = make<SVGPolylineElement>("polyline", "geometry", "stroke", index * 0.16);
          if (!arc) return;
          const points: string[] = [];
          for (let degree = from; degree <= to; degree += 6) {
            const angle = (degree * Math.PI) / 180;
            const offset = index * 0.06;
            points.push(
              `${(cx + Math.cos(angle) * rx * (1 + offset)).toFixed(1)},${(cy + Math.sin(angle) * ry * (1 + offset)).toFixed(1)}`,
            );
          }
          arc.setAttribute("points", points.join(" "));
          dashed(shapesRef.current[shapesRef.current.length - 1]);
        });
      }

      // MATERIAL — etch hatches on the aperture + the single Glacier dot.
      if (scene) {
        const ax = scene.x + scene.w * 0.66;
        const ay = scene.y + scene.h * 0.3;
        for (let i = 0; i < 3; i += 1) {
          const el = make<SVGLineElement>("line", "signal", "stroke", i * 0.12);
          if (!el) continue;
          el.setAttribute("x1", String(ax + i * 14));
          el.setAttribute("y1", String(ay + i * 16));
          el.setAttribute("x2", String(ax + 34 + i * 14));
          el.setAttribute("y2", String(ay + 12 + i * 16));
          el.setAttribute("class", "field-swarm__stroke-wide");
          dashed(shapesRef.current[shapesRef.current.length - 1]);
        }
        const dot = make<SVGCircleElement>("circle", "signal", "fade", 0.45);
        if (dot) {
          dot.setAttribute("cx", String(scene.x + scene.w * 0.62));
          dot.setAttribute("cy", String(scene.y + scene.h * 0.52));
          dot.setAttribute("r", "3");
          dot.style.opacity = "0";
        }
      }

      // NAVIGATOR — diagonal leader aperture→CTA + the CTA rule.
      if (scene && cta) {
        line("research", cx, cy, cta.x + cta.w, cta.y + cta.h, 0);
      }
      if (cta) {
        const el = make<SVGLineElement>("line", "research", "stroke", 0.35);
        if (el) {
          const y = cta.y + cta.h - 1;
          el.setAttribute("x1", String(cta.x));
          el.setAttribute("x2", String(cta.x + cta.w));
          el.setAttribute("y1", String(y));
          el.setAttribute("y2", String(y));
          const meta = shapesRef.current[shapesRef.current.length - 1];
          if (meta) {
            dashed(meta);
            // Pre-drawn 40px lead like the original SIGNAL rule.
            el.setAttribute("stroke-dashoffset", `${Math.max(0, meta.len - 40)}`);
          }
        }
      }

      // SUPERVISOR — alignment sweep + frame corner locks.
      if (label) {
        line(
          "supervisor",
          label.x - 24,
          label.y - 20,
          Math.max(label.x + label.w + 40, viewWidth() * 0.72),
          label.y - 20,
          0.3,
        );
        const corners: Array<readonly [number, number, number, number]> = [
          [label.x - 8, label.y - 8, 14, 14],
          [label.x + label.w + 8, label.y - 8, -14, 14],
          [label.x - 8, label.y + label.h + 8, 14, -14],
          [label.x + label.w + 8, label.y + label.h + 8, -14, -14],
        ];
        corners.forEach(([x, y, dx, dy], i) => {
          const el = make<SVGPathElement>("path", "supervisor", "fade", 0.7 + i * 0.1);
          if (!el) return;
          el.setAttribute("d", `M0 ${dy}V0H${dx}`);
          el.setAttribute("transform", `translate(${x} ${y})`);
          el.style.opacity = "0";
        });
      }
    };

    build();
    svg.setAttribute("aria-hidden", "true");
    svg.style.pointerEvents = "none";
    groupsRef.current = Array.from(svg.querySelectorAll<SVGElement>("[data-agent]"));

    const label = boxOf('[data-swarm="label"]');
    const scale = boxOf('[data-swarm="scale"]');
    const scene = boxOf('[data-swarm="scene"]');
    const cta = boxOf('[data-swarm="cta"]');
    const annotations = boxOf('[data-swarm="annotations"]');
    const vw = viewWidth();
    const vh = viewHeight();
    const cx = scene ? scene.x + scene.w * 0.6 : vw * 0.58;
    const cy = scene ? scene.y + scene.h * 0.46 : vh * 0.46;
    const rx = scene ? Math.min(scene.w * 0.3, scene.h * 0.48) : 180;
    const ry = rx * 0.78;

    const tl = gsap.timeline({
      paused: true,
      onUpdate: () => {
        const t = tl.time();
        const d = tl.duration() || totalS;
        effectBus.setSwarmProgress(clamp(t / d, 0, 1));
        let index = 0;
        includedHere.forEach((agent, i) => {
          if (t >= agent.at * T) index = i;
        });
        if (index !== activeAgentRef.current) {
          activeAgentRef.current = index;
          setActiveAgent(index);
        }
      },
      onComplete: () => finish(true),
    });
    timelineRef.current = tl;

    /* -- cursor route helper: glide -> anticipation -> overshoot strike -> dwell */
    interface Stop {
      x: number;
      y: number;
      dwell?: number;
    }
    const route = (
      chip: HTMLDivElement,
      agent: AgentCfg,
      entry: readonly [number, number],
      stops: Stop[],
      exitTo: readonly [number, number],
    ): number => {
      const t0 = agent.at * T;
      const first = stops[0];
      const dx = first.x - entry[0];
      const dy = first.y - entry[1];
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const staging: readonly [number, number] = [
        first.x - ux * 84,
        first.y - uy * 84,
      ];
      const pullback: readonly [number, number] = [
        first.x - ux * 104,
        first.y - uy * 104,
      ];
      gsap.set(chip, { x: entry[0], y: entry[1], rotation: agent.tilt, opacity: 0 });
      tl.fromTo(
        chip,
        { x: entry[0], y: entry[1], opacity: 0, rotation: agent.tilt },
        { x: staging[0], y: staging[1], opacity: 1, duration: 0.55 * T, ease: "power3.out" },
        t0,
      );
      // Anticipation: a short pullback opposite the approach direction.
      tl.to(
        chip,
        { x: pullback[0], y: pullback[1], duration: 0.16 * T, ease: "power2.in" },
        t0 + 0.55 * T,
      );
      // Strike with controlled overshoot, then settle.
      tl.to(
        chip,
        { x: first.x, y: first.y, rotation: 0, duration: 0.34 * T, ease: "back.out(1.6)" },
        t0 + 0.71 * T,
      );
      let cursor = t0 + 1.05 * T;
      for (let i = 1; i < stops.length; i += 1) {
        const from = stops[i - 1];
        const to = stops[i];
        const mid = [(from.x + to.x) / 2, (from.y + to.y) / 2 - 18] as const;
        tl.to(chip, { x: mid[0], y: mid[1], duration: 0.3 * T, ease: "power2.inOut" }, cursor);
        tl.to(
          chip,
          { x: to.x, y: to.y, duration: 0.18 * T, ease: "back.out(1.4)" },
          cursor + 0.3 * T,
        );
        cursor += (0.48 + (to.dwell ?? 0.15)) * T;
      }
      const dwellEnd = cursor + (stops[stops.length - 1].dwell ?? 0.3) * T;
      tl.to(
        chip,
        { x: exitTo[0], y: exitTo[1], opacity: 0, duration: 0.45 * T, ease: "power2.in" },
        dwellEnd,
      );
      return t0 + 1.05 * T;
    };

    const strikeAt = new Map<SwarmAgentId, number>();
    const chipOf = (id: SwarmAgentId) => chipRefs.current[id] ?? null;

    if (included.has("structure") && chipOf("structure") && label) {
      strikeAt.set(
        "structure",
        route(chipOf("structure")!, AGENTS[0], [-30, -24], [
          { x: label.x - 8, y: label.y - 8, dwell: 0.5 },
        ], [-40, label.y - 60]),
      );
    }
    if (included.has("data") && chipOf("data") && scale) {
      const stops: Stop[] = [
        { x: scale.x + 92, y: scale.y + scale.h * 0.4, dwell: 0.55 },
      ];
      if (annotations) {
        stops.push({
          x: annotations.x + annotations.w * 0.5,
          y: annotations.y - 10,
          dwell: 0.4,
        });
      }
      strikeAt.set(
        "data",
        route(chipOf("data")!, AGENTS[1], [vw + 24, 40], stops, [vw + 30, stops[0].y - 30]),
      );
    }
    if (included.has("type") && chipOf("type") && label) {
      const kicker = boxOf('[data-swarm="kicker"]');
      const name = boxOf('[data-swarm="name"]');
      strikeAt.set(
        "type",
        route(chipOf("type")!, AGENTS[2], [-30, vh * 0.62], [
          { x: (kicker?.x ?? label.x) + 6, y: (kicker?.y ?? label.y) + 4, dwell: 0.35 },
          { x: (name?.x ?? label.x) + 8, y: (name?.y ?? label.y) + (name?.h ?? 40) - 4, dwell: 0.45 },
        ], [-40, vh * 0.4]),
      );
    }
    if (included.has("cartographer") && chipOf("cartographer") && scene) {
      strikeAt.set(
        "cartographer",
        route(chipOf("cartographer")!, AGENTS[3], [vw * 0.2, vh + 24], [
          { x: cx - rx, y: cy, dwell: 0.3 },
          { x: cx, y: cy - ry, dwell: 0.3 },
          { x: cx + rx * 0.72, y: cy + ry * 0.55, dwell: 0.4 },
        ], [cx + rx + 50, vh + 24]),
      );
    }

    /* ENGINEER — proxy-object route so the follow loop can lerp the chip
       onto the live projected aperture anchor after the connect beat. */
    const engineerChip = chipOf("geometry");
    const engPos = { x: -40, y: -40, r: -12 };
    let engineerStrike = 3.7 * T + 1.05 * T;
    if (engineerChip) {
      const entry: readonly [number, number] = [vw * 0.58, -24];
      const targetX = cx;
      const targetY = cy;
      const dx = targetX - entry[0];
      const dy = targetY - entry[1];
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const applyEng = () => {
        engineerChip.style.transform = `translate(${engPos.x.toFixed(1)}px, ${engPos.y.toFixed(1)}px) rotate(${engPos.r.toFixed(1)}deg)`;
      };
      const t0 = AGENTS[4].at * T;
      engPos.x = entry[0];
      engPos.y = entry[1];
      engPos.r = -12;
      gsap.set(engineerChip, { opacity: 0 });
      const engTl = tl;
      engTl.fromTo(
        engPos,
        { x: entry[0], y: entry[1], r: -12 },
        {
          x: targetX - ux * 84,
          y: targetY - uy * 84,
          duration: 0.55 * T,
          ease: "power3.out",
          onUpdate: () => {
            engineerChip.style.opacity = "1";
            applyEng();
          },
        },
        t0,
      );
      engTl.to(
        engPos,
        {
          x: targetX - ux * 104,
          y: targetY - uy * 104,
          duration: 0.16 * T,
          ease: "power2.in",
          onUpdate: applyEng,
        },
        t0 + 0.55 * T,
      );
      engTl.to(
        engPos,
        {
          x: targetX,
          y: targetY,
          r: 0,
          duration: 0.34 * T,
          ease: "back.out(1.6)",
          onUpdate: applyEng,
        },
        t0 + 0.71 * T,
      );
      engineerStrike = t0 + 1.05 * T;
      // Connect: aperture anchor locks — fire the existing iris beat and
      // hand the chip to the live projected anchor (follow loop lerps).
      engTl.call(
        () => {
          engineerConnectedRef.current = true;
          dispatchEffect("clip", "start", 1);
        },
        [],
        engineerStrike,
      );
      const exitAt = engineerStrike + 1.25 * T;
      engTl.call(
        () => {
          engineerConnectedRef.current = false;
        },
        [],
        exitAt,
      );
      engTl.to(
        engPos,
        {
          x: targetX + 90,
          y: targetY - 120,
          duration: 0.45 * T,
          ease: "power2.in",
          onUpdate: applyEng,
        },
        exitAt,
      );
      engTl.to(
        engineerChip,
        { opacity: 0, duration: 0.3 * T, ease: "power2.in" },
        exitAt + 0.15 * T,
      );
      strikeAt.set("geometry", engineerStrike);
    }

    if (included.has("signal") && chipOf("signal") && label) {
      strikeAt.set(
        "signal",
        route(chipOf("signal")!, AGENTS[5], [vw * 0.85, -24], [
          { x: label.x + label.w + 8, y: label.y + label.h * 0.5, dwell: 0.5 },
        ], [vw + 30, label.y + 40]),
      );
    }
    if (included.has("research") && chipOf("research") && cta) {
      strikeAt.set(
        "research",
        route(chipOf("research")!, AGENTS[6], [vw * 0.72, vh + 24], [
          { x: cta.x + cta.w, y: cta.y + cta.h, dwell: 0.5 },
        ], [vw * 0.72, vh + 30]),
      );
    }
    if (included.has("supervisor") && chipOf("supervisor") && label) {
      strikeAt.set(
        "supervisor",
        route(chipOf("supervisor")!, AGENTS[7], [vw + 24, label.y - 20], [
          { x: label.x + label.w + 8, y: label.y - 8, dwell: 0.25 },
          { x: label.x - 8, y: label.y - 8, dwell: 0.55 },
        ], [-40, label.y - 30]),
      );
    }

    /* Proxy strokes, causally after each cursor strike. */
    for (const meta of shapesRef.current) {
      const base = strikeAt.get(meta.agent);
      if (base === undefined) continue;
      if (meta.agent === "structure" && meta.kind === "fade") continue;
      if (meta.agent === "supervisor" && meta.kind === "fade") continue;
      const at = base + meta.late * T;
      if (meta.kind === "stroke") {
        tl.fromTo(
          meta.el,
          { strokeDashoffset: meta.len, opacity: 0 },
          {
            strokeDashoffset: 0,
            opacity: 1,
            duration: (meta.agent === "type" ? 0.7 : 0.55) * T,
            ease: "power2.inOut",
          },
          at,
        );
      } else {
        tl.fromTo(
          meta.el,
          { opacity: 0 },
          { opacity: 1, duration: 0.3 * T, ease: "power1.out" },
          at,
        );
      }
    }

    /* Engineer arcs lead, then fade as the real bands seat. */
    const arcMetas = shapesRef.current.filter(
      (m) => m.agent === "geometry" && m.kind === "stroke",
    );
    if (arcMetas.length) {
      tl.to(
        arcMetas.map((m) => m.el),
        { opacity: 0, duration: 0.7 * T, ease: "power1.inOut" },
        engineerStrike + 1.7 * T,
      );
    }

    /* Act 00 void ticks (independent of any single strike). */
    const voidMetas = shapesRef.current.filter(
      (m) => m.agent === "structure" && m.kind === "fade",
    );
    if (voidMetas.length) {
      tl.fromTo(
        voidMetas.map((m) => m.el),
        { opacity: 0 },
        { opacity: 0.8, duration: 0.3 * T, stagger: 0.06 * T },
        0.12 * T,
      );
    }
    const cornerMetas = shapesRef.current.filter(
      (m) => m.agent === "supervisor" && m.kind === "fade",
    );
    if (cornerMetas.length && strikeAt.has("supervisor")) {
      tl.fromTo(
        cornerMetas.map((m) => m.el),
        { opacity: 0 },
        { opacity: 1, duration: 0.25 * T, stagger: 0.08 * T },
        (strikeAt.get("supervisor") ?? 0) + 0.55 * T,
      );
    }

    /* Final fade + settle, then handover (bridge commits the arrival). */
    tl.to(
      shapesRef.current.map((m) => m.el),
      { opacity: 0, duration: 0.3 * T, stagger: 0.012 },
      totalS - 0.55 * T,
    );
    tl.seek(0);
    tl.play();

    /* Fine-pointer follow (cached groups) + Engineer anchor lerp. */
    let followFrame = 0;
    let frameCount = 0;
    if (finePointer) {
      const follow = () => {
        followFrame = window.requestAnimationFrame(follow);
        frameCount += 1;
        const pointer = effectBus.signals.liquid;
        for (const group of groupsRef.current) {
          const bias = group.getAttribute("data-agent") === "signal" ? 3 : 1.5;
          group.style.transform = `translate(${(pointer.x * bias).toFixed(2)}px, ${(pointer.y * bias).toFixed(2)}px)`;
        }
        if (engineerConnectedRef.current && engineerChip) {
          const sample = sceneAnchors.read(APERTURE_ANCHORS.inner);
          if (sample && sample.visible && performance.now() - sample.ts < 250) {
            const tx = sample.x;
            const ty = sample.y - header;
            engPos.x += (tx - engPos.x) * 0.12;
            engPos.y += (ty - engPos.y) * 0.12;
            engineerChip.style.transform = `translate(${engPos.x.toFixed(1)}px, ${engPos.y.toFixed(1)}px)`;
            if (frameCount % 6 === 0 && engineerCoordsRef.current) {
              engineerCoordsRef.current.textContent = `${Math.round(engPos.x)},${Math.round(Math.round(engPos.y))}`;
            }
          }
        }
      };
      followFrame = window.requestAnimationFrame(follow);
    }

    // Touch: first tap in the hero settles everything immediately.
    const onTouch = (rawEvent: Event) => {
      const event = rawEvent as PointerEvent;
      if (event.pointerType !== "touch") return;
      finish(true);
    };
    const hero = document.querySelector<HTMLElement>('[data-swarm="hero"]');
    hero?.addEventListener("pointerdown", onTouch, { passive: true });

    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (finishedRef.current) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest?.(EDITABLE)) return;
      if (
        event.key === "Escape" &&
        document.querySelector('.field-index[data-open="true"] [role="dialog"]')
      ) {
        return;
      }
      if (event.key === "Enter" && target?.closest?.(INTERACTIVE)) return;
      if (event.key === "Enter" || event.key === "Escape") {
        finish(true);
        return;
      }
      if (!CAMERA_KEYS.has(event.key)) finish(true);
    };
    const onResize = () => finish(true);
    const onPageHide = () => {
      if (!finishedRef.current) persistSeen();
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    window.addEventListener("pagehide", onPageHide);

    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pagehide", onPageHide);
      hero?.removeEventListener("pointerdown", onTouch);
      window.cancelAnimationFrame(followFrame);
      clearProxies();
      effectBus.setSwarmProgress(1);
      effectBus.activate(null);
      setRunning(false);
      // Real unmount/navigation away is an early exit: settle the flag so the
      // construction never replays. StrictMode/media reruns cancel this on
      // their immediate next mount.
      if (!finishedRef.current) scheduleExitFlag(persistSeen);
    };
  }, [
    clearProxies,
    dispatch,
    effectBus,
    finish,
    mobile,
    pathname,
    persistSeen,
    runKey,
    staticMode,
  ]);

  if (!eligible) return null;

  return (
    <>
      <div
        ref={rootRef}
        className="field-swarm"
        hidden
        aria-hidden="true"
        data-running={running}
      >
        <svg
          ref={svgRef}
          className="field-swarm__proxies"
          aria-hidden="true"
          focusable="false"
        />
        {includedAgents.map((agent) => (
          <div
            key={agent.id}
            ref={(element) => {
              chipRefs.current[agent.id] = element;
            }}
            className="field-swarm__cursor"
            data-agent={agent.id}
            style={{ "--agent-color": agent.color } as CSSProperties}
          >
            <AgentGlyph id={agent.id} />
            <span className="field-swarm__cursor-label">
              {agent.label}
              {agent.id === "geometry" ? (
                <span ref={engineerCoordsRef} className="field-swarm__cursor-coords">
                  {" "}· 0,0
                </span>
              ) : null}
            </span>
          </div>
        ))}
        <div className="field-swarm__legend" aria-hidden="true">
          {includedAgents.map((agent, index) => (
            <span
              key={agent.id}
              className="field-swarm__agent"
              data-agent={agent.id}
              data-active={index === activeAgent}
            >
              <span className="field-swarm__agent-label">{agent.label}</span>
              <span className="field-swarm__agent-role">{agent.role}</span>
            </span>
          ))}
        </div>
      </div>
      {running && slot
        ? createPortal(
            <button
              type="button"
              className="field-swarm__skip"
              onClick={() => finish(true)}
              aria-label="Skip arrival choreography"
            >
              <span className="field-swarm__skip-long">SKIP ARRIVAL</span>
              <span className="field-swarm__skip-short">SKIP</span>
            </button>,
            slot,
          )
        : null}
      {!running && showReplay && slot
        ? createPortal(
            <button
              type="button"
              className="field-swarm__skip"
              onClick={() => setRunKey((value) => value + 1)}
              aria-label="Replay swarm construction"
            >
              <span className="field-swarm__skip-long">REPLAY ASSEMBLY</span>
              <span className="field-swarm__skip-short">REPLAY</span>
            </button>,
            slot,
          )
        : null}
    </>
  );
}
