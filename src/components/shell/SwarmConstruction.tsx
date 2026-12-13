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
import { createTimeline, stagger, type Timeline } from "animejs";
import { useField } from "@/components/field-provider";
import { FIELD_PATH, SWARM_SEEN_KEY } from "@/lib/swarm-shared";
import type { SwarmAgentId } from "@/types";

const SEEN_KEY = SWARM_SEEN_KEY;
const END_MS = 5600;

/** Phase starts in ms, from V3_SPEC §3. TYPE's tail overlaps GEOMETRY by
 *  exactly 200 ms; no other pair of agents shares a Glacier role. */
const AGENTS: ReadonlyArray<{
  id: SwarmAgentId;
  label: string;
  role: string;
  at: number;
  /** Distinct cursor identity colour (brief FX-10). Cursor chips only;
   *  the proxy strokes stay in the six-colour palette. */
  color: string;
}> = [
  { id: "structure", label: "STRUCTURE", role: "RAILS / HAIRLINES", at: 0, color: "#91beb4" },
  { id: "data", label: "DATA", role: "SCALE / NUMERALS", at: 600, color: "#c9a86a" },
  { id: "type", label: "TYPE", role: "WORDS / TRACKING", at: 1400, color: "#e6eceb" },
  { id: "geometry", label: "GEOMETRY", role: "APERTURE ARCS", at: 2200, color: "#8fb8d8" },
  { id: "research", label: "RESEARCH", role: "STATION LEADERS", at: 3200, color: "#b48fd8" },
  { id: "signal", label: "SIGNAL", role: "PROBE / CTA", at: 4600, color: "#e08a5a" },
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
}

function cssPx(name: string, fallback: number): number {
  const parsed = Number.parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue(name),
  );
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * FX-10. Six cursor-agent identities draw aria-hidden SVG proxies over the
 * already-rendered DOM. Proxies never hold content, never take focus and never
 * enter the header/rail bands. DOM text is the source of truth at every
 * instant; every proxy is removed at handoff.
 */
export function SwarmConstruction() {
  const { state, effectBus } = useField();
  const pathname = usePathname();
  const svgRef = useRef<SVGSVGElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<Timeline | null>(null);
  const touchRef = useRef<Timeline | null>(null);
  const shapesRef = useRef<SVGElement[]>([]);
  const cursorRefs = useRef<Array<HTMLDivElement | null>>([]);
  const finishedRef = useRef(false);
  const activeAgentRef = useRef(0);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [running, setRunning] = useState(false);
  const [activeAgent, setActiveAgent] = useState(0);

  const staticMode = state.motion === "reduced" || state.motionOff;
  const eligible = pathname === FIELD_PATH && !staticMode;

  const dispatch = useCallback((action: "start" | "end", value?: number) => {
    window.dispatchEvent(
      new CustomEvent("field:v3-effect", {
        detail: {
          id: "swarm",
          action,
          ...(value === undefined ? {} : { value }),
        },
      }),
    );
  }, []);

  const persistSeen = useCallback(() => {
    try {
      window.localStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Storage can be blocked; the settled DOM still never replays.
    }
  }, []);

  const clearProxies = useCallback(() => {
    timelineRef.current?.cancel();
    timelineRef.current = null;
    touchRef.current?.cancel();
    touchRef.current = null;
    const svg = svgRef.current;
    if (svg) svg.replaceChildren();
    shapesRef.current = [];
    for (const cursor of cursorRefs.current) {
      if (cursor) cursor.style.opacity = "0";
    }
    if (rootRef.current) rootRef.current.hidden = true;
  }, []);

  const finish = useCallback(
    (persist: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      clearProxies();
      setRunning(false);
      effectBus.setSwarmProgress(1);
      effectBus.activate(null);
      dispatch("end", 1);
      if (persist) persistSeen();
    },
    [clearProxies, dispatch, effectBus, persistSeen],
  );

  useEffect(() => {
    // A new mount (including StrictMode's simulated remount) cancels any
    // flag scheduled by the previous cleanup before it can be written.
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
    if (seen) {
      effectBus.setSwarmProgress(1);
      return;
    }

    // Deferred so React does not cascade a synchronous render from this effect.
    queueMicrotask(() => setSlot(document.getElementById("field-calibration-slot")));
    const svg = svgRef.current;
    const root = rootRef.current;
    if (!svg || !root) return;
    root.hidden = false;
    finishedRef.current = false;
    setRunning(true);
    effectBus.setSwarmProgress(0);
    effectBus.activate("swarm");
    dispatch("start", 0);

    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const mobile = state.media !== "desktop";
    const header = cssPx("--field-header-height", 56);
    const rail = cssPx("--field-rail-height", 52);
    const viewWidth = () => window.innerWidth;
    const viewHeight = () => Math.max(240, window.innerHeight - header - rail);
    const syncViewBox = () =>
      svg.setAttribute("viewBox", `0 0 ${viewWidth()} ${viewHeight()}`);
    syncViewBox();

    const boxOf = (selector: string): Box | null => {
      const target = document.querySelector(selector);
      if (!target) return null;
      const rect = target.getBoundingClientRect();
      return {
        x: rect.left,
        y: rect.top - header,
        w: rect.width,
        h: rect.height,
      };
    };

    const make = <T extends SVGElement>(tag: string, agent: SwarmAgentId): T => {
      const element = document.createElementNS(SVG_NS, tag) as T;
      element.setAttribute("data-agent", agent);
      element.setAttribute("vector-effect", "non-scaling-stroke");
      svg.appendChild(element);
      shapesRef.current.push(element);
      return element;
    };

    const dashed = (element: SVGElement, opacity = 0) => {
      const path = element as SVGPathElement;
      const length =
        typeof path.getTotalLength === "function" ? path.getTotalLength() : 0;
      if (length) {
        element.setAttribute("stroke-dasharray", `${Math.ceil(length)}`);
        element.setAttribute("stroke-dashoffset", `${Math.ceil(length)}`);
      }
      element.style.opacity = String(opacity);
    };

    const build = () => {
      svg.replaceChildren();
      shapesRef.current = [];
      syncViewBox();

      const label = boxOf('[data-swarm="label"]');
      const scale = boxOf('[data-swarm="scale"]');
      const scene = boxOf('[data-swarm="scene"]');
      const cta = boxOf('[data-swarm="cta"]');

      // STRUCTURE — two stroke draws, at most four paths (two on mobile).
      if (label) {
        const frame = make<SVGRectElement>("rect", "structure");
        frame.setAttribute("x", String(label.x - 8));
        frame.setAttribute("y", String(label.y - 8));
        frame.setAttribute("width", String(label.w + 16));
        frame.setAttribute("height", String(label.h + 16));
        dashed(frame);
      }
      if (scale) {
        const rule = make<SVGLineElement>("line", "structure");
        rule.setAttribute("x1", String(scale.x - 4));
        rule.setAttribute("x2", String(scale.x + 76));
        rule.setAttribute("y1", String(scale.y - 6));
        rule.setAttribute("y2", String(scale.y - 6));
        dashed(rule);
        if (!mobile) {
          const drop = make<SVGLineElement>("line", "structure");
          drop.setAttribute("x1", String(scale.x - 4));
          drop.setAttribute("x2", String(scale.x - 4));
          drop.setAttribute("y1", String(scale.y - 6));
          drop.setAttribute("y2", String(scale.y + scale.h + 6));
          dashed(drop);
        }
      }

      // DATA — indexed ticks on the real scale; numerals fade in last.
      if (scale) {
        const tickCount = mobile ? 5 : 9;
        for (let i = 0; i < tickCount; i += 1) {
          const tick = make<SVGLineElement>("line", "data");
          const y = scale.y + (scale.h * i) / (tickCount - 1);
          const major = i % 2 === 0;
          tick.setAttribute("x1", String(scale.x - 4));
          tick.setAttribute("x2", String(scale.x + (major ? 20 : 10)));
          tick.setAttribute("y1", String(y));
          tick.setAttribute("y2", String(y));
          dashed(tick);
        }
        // No numeral proxies: the real scale numerals are already rendered
        // in the DOM, and drawing the same values a few pixels offset read
        // as doubled, garbled figures. The DATA ticks above highlight the
        // existing scale instead of duplicating it.
      }

      // TYPE — one underline sweep beneath each real text block (kicker,
      // name, discipline). Per-word outline rects over the kinetic units
      // read as strikethrough garble over the still-revealing type.
      for (const selector of [
        '[data-swarm="kicker"]',
        '[data-swarm="name"]',
        '[data-swarm="discipline"]',
      ]) {
        const block = boxOf(selector);
        if (!block) continue;
        const lines = Math.max(
          1,
          Math.round(block.h / Math.max(16, block.h)),
        );
        for (let line = 0; line < Math.min(lines, 3); line += 1) {
          const rule = make<SVGLineElement>("line", "type");
          const y = block.y + block.h - 2 - line * 2;
          rule.setAttribute("x1", String(block.x));
          rule.setAttribute("x2", String(block.x + block.w));
          rule.setAttribute("y1", String(y));
          rule.setAttribute("y2", String(y));
          dashed(rule);
        }
      }

      // GEOMETRY — three partial aperture arcs (two on mobile).
      if (scene) {
        const cx = scene.x + scene.w * 0.58;
        const cy = scene.y + scene.h * 0.46;
        const rx = Math.min(scene.w * 0.3, scene.h * 0.48);
        const ry = rx * 0.78;
        const sweeps: ReadonlyArray<readonly [number, number]> = [
          [20, 205],
          [105, 330],
          [265, 350],
        ];
        sweeps.slice(0, mobile ? 2 : 3).forEach(([from, to], index) => {
          const arc = make<SVGPolylineElement>("polyline", "geometry");
          const points: string[] = [];
          for (let degree = from; degree <= to; degree += 6) {
            const angle = (degree * Math.PI) / 180;
            const offset = index * 0.06;
            points.push(
              `${(cx + Math.cos(angle) * rx * (1 + offset)).toFixed(1)},${(cy + Math.sin(angle) * ry * (1 + offset)).toFixed(1)}`,
            );
          }
          arc.setAttribute("points", points.join(" "));
          dashed(arc);
        });
      }

      // RESEARCH — hairline leaders to the real station links.
      const stations = Array.from(
        document.querySelectorAll<HTMLElement>("[data-swarm-station]"),
      ).slice(0, mobile ? 2 : 3);
      for (const station of stations) {
        const rect = station.getBoundingClientRect();
        const y = rect.top - header + rect.height / 2;
        // A station below the fold never draws into the reserved rail band.
        if (y < 8 || y > viewHeight() - 8) continue;
        const leader = make<SVGLineElement>("line", "research");
        leader.setAttribute("x1", String(rect.left + 6));
        leader.setAttribute("x2", String(rect.left + 6));
        leader.setAttribute("y1", String(y + 18));
        leader.setAttribute("y2", String(y));
        dashed(leader);
        const stationLabel =
          station.getAttribute("data-swarm-station") ?? "STATION";
        const text = make<SVGTextElement>("text", "research");
        text.textContent = stationLabel;
        text.setAttribute("x", String(rect.left + 12));
        text.setAttribute("y", String(y + 22));
        text.setAttribute("class", "field-swarm__station-label");
        text.style.opacity = "0";
      }

      // SIGNAL — the single Glacier dot and the CTA rule.
      if (scene) {
        const dot = make<SVGCircleElement>("circle", "signal");
        dot.setAttribute("cx", String(scene.x + scene.w * 0.62));
        dot.setAttribute("cy", String(scene.y + scene.h * 0.52));
        dot.setAttribute("r", "3");
        dot.style.opacity = "0";
      }
      if (cta) {
        const rule = make<SVGLineElement>("line", "signal");
        const y = cta.y + cta.h - 1;
        const length = cta.w;
        rule.setAttribute("x1", String(cta.x));
        rule.setAttribute("x2", String(cta.x + length));
        rule.setAttribute("y1", String(y));
        rule.setAttribute("y2", String(y));
        rule.setAttribute("stroke-dasharray", `${Math.ceil(length)}`);
        rule.setAttribute("stroke-dashoffset", `${Math.ceil(length - 40)}`);
        rule.style.opacity = "0";
      }
    };

    build();
    svg.setAttribute("aria-hidden", "true");
    svg.style.pointerEvents = "none";

    const byAgent = (agent: SwarmAgentId) =>
      shapesRef.current.filter(
        (shape) => shape.getAttribute("data-agent") === agent,
      );
    const isStroke = (shape: SVGElement) =>
      !["text", "circle"].includes(shape.tagName.toLowerCase());

    const timeline = createTimeline({
      autoplay: false,
      defaults: { ease: "outCubic" },
      onUpdate: (timer) => {
        if (!timer.duration) return;
        effectBus.setSwarmProgress(
          clamp(timer.currentTime / timer.duration, 0, 1),
        );
        let index = 0;
        for (let i = 0; i < AGENTS.length; i += 1) {
          if (timer.currentTime >= AGENTS[i].at) index = i;
        }
        if (index !== activeAgentRef.current) {
          activeAgentRef.current = index;
          setActiveAgent(index);
        }
      },
      onComplete: () => finish(true),
    });
    timelineRef.current = timeline;

    for (const agent of AGENTS) {
      const strokes = byAgent(agent.id).filter(isStroke);
      const fades = byAgent(agent.id).filter((shape) => !isStroke(shape));
      if (strokes.length) {
        timeline.add(
          strokes,
          {
            strokeDashoffset: 0,
            opacity: [0, 1],
            duration: agent.id === "type" ? 900 : 700,
            delay: stagger(mobile ? 35 : 60),
          },
          agent.at,
        );
      }
      if (fades.length) {
        timeline.add(
          fades,
          {
            opacity: [0, 1],
            duration: 340,
            delay: stagger(40),
          },
          agent.at + (agent.id === "signal" ? 0 : 380),
        );
      }
    }
    // Visible cursor agents (brief FX-10): each identity enters from its own
    // edge, travels to the element it constructs, then hands off. Chips are
    // aria-hidden decoration inside the already-hidden swarm root.
    const labelBox = boxOf('[data-swarm="label"]');
    const scaleBox = boxOf('[data-swarm="scale"]');
    const sceneBox = boxOf('[data-swarm="scene"]');
    const ctaBox = boxOf('[data-swarm="cta"]');
    const vw = viewWidth();
    const vh = viewHeight();
    const cursorTargets: Array<{ from: [number, number]; to: [number, number] }> = [
      // STRUCTURE sweeps in from the top-left to the layout frame corner.
      { from: [-30, -24], to: labelBox ? [labelBox.x - 8, labelBox.y - 8] : [60, 60] },
      // DATA enters from the right onto the scale.
      { from: [vw + 24, 40], to: scaleBox ? [scaleBox.x + 90, scaleBox.y + scaleBox.h * 0.4] : [120, 120] },
      // TYPE glides in from the left along the name block.
      { from: [-30, vh * 0.62], to: labelBox ? [labelBox.x + labelBox.w * 0.55, labelBox.y + labelBox.h * 0.45] : [80, 200] },
      // GEOMETRY descends from the top to the aperture centre.
      { from: [vw * 0.58, -24], to: sceneBox ? [sceneBox.x + sceneBox.w * 0.58, sceneBox.y + sceneBox.h * 0.46] : [vw * 0.58, vh * 0.4] },
      // RESEARCH enters from the right toward the station leaders.
      { from: [vw + 24, vh * 0.78], to: labelBox ? [labelBox.x + labelBox.w + 24, labelBox.y + labelBox.h * 0.7] : [vw * 0.6, vh * 0.7] },
      // SIGNAL rises from the bottom-right to the CTA rule.
      { from: [vw * 0.72, vh + 24], to: ctaBox ? [ctaBox.x + ctaBox.w - 8, ctaBox.y + ctaBox.h] : [vw * 0.4, vh * 0.8] },
    ];
    AGENTS.forEach((agent, index) => {
      const chip = cursorRefs.current[index];
      const target = cursorTargets[index];
      if (!chip || !target) return;
      timeline.add(
        chip,
        {
          opacity: [0, 1],
          x: [target.from[0], target.to[0]],
          y: [target.from[1], target.to[1]],
          duration: 700,
          ease: "outCubic",
        },
        agent.at,
      );
      timeline.add(chip, { opacity: 0, duration: 200, ease: "inCubic" }, agent.at + 980);
    });

    timeline.add(
      shapesRef.current,
      { opacity: 0, duration: 240, delay: stagger(12) },
      END_MS - 240,
    );
    timeline.seek(0);
    timeline.play();

    // Fine pointer only: a bounded ±3 px agent-follow written to transforms.
    let followFrame = 0;
    if (finePointer) {
      const follow = () => {
        followFrame = window.requestAnimationFrame(follow);
        const pointer = effectBus.signals.liquid;
        for (const group of Array.from(
          svg.querySelectorAll<SVGGElement>("[data-agent]"),
        )) {
          const bias = group.getAttribute("data-agent") === "signal" ? 3 : 1.5;
          group.style.transform = `translate(${(pointer.x * bias).toFixed(2)}px, ${(pointer.y * bias).toFixed(2)}px)`;
        }
      };
      followFrame = window.requestAnimationFrame(follow);
    }

    // Touch: no hover-only state. The first tap in the hero shows the same
    // proxies for 600 ms, then hands back to the DOM.
    let touchTriggered = false;
    const onTouch = (rawEvent: Event) => {
      const event = rawEvent as PointerEvent;
      if (event.pointerType !== "touch" || touchTriggered) return;
      touchTriggered = true;
      timeline.cancel();
      timelineRef.current = null;
      const tap = createTimeline({ onComplete: () => finish(true) });
      tap.add(shapesRef.current, { opacity: [0, 1], duration: 300 }, 0);
      tap.add(shapesRef.current, { opacity: 0, duration: 300 }, 300);
      touchRef.current = tap;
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
    // Leaving the document (reload, back/forward, external link) is an early
    // exit: the arrival must not replay on the visitor's next visit.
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
    pathname,
    persistSeen,
    staticMode,
    state.media,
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
        {AGENTS.map((agent, index) => (
          <div
            key={agent.id}
            ref={(element) => {
              cursorRefs.current[index] = element;
            }}
            className="field-swarm__cursor"
            data-agent={agent.id}
            style={{ "--agent-color": agent.color } as CSSProperties}
          >
            <svg
              className="field-swarm__cursor-arrow"
              viewBox="0 0 24 28"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M4 2 L21 13 L12 15 L15 24 L11 26 L8 17 L4 22 Z" />
            </svg>
            <span className="field-swarm__cursor-label">{agent.label}</span>
          </div>
        ))}
        <div className="field-swarm__legend" aria-hidden="true">
          {AGENTS.map((agent, index) => (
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
    </>
  );
}
