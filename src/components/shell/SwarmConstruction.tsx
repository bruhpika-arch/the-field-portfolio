"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { createTimeline, stagger, type Timeline } from "animejs";
import { useField } from "@/components/field-provider";
import type { SwarmAgentId } from "@/types";

const SEEN_KEY = "field:v3:swarm-seen";
const END_MS = 5600;

/** Phase starts in ms, from V3_SPEC §3. TYPE's tail overlaps GEOMETRY by
 *  exactly 200 ms; no other pair of agents shares a Glacier role. */
const AGENTS: ReadonlyArray<{
  id: SwarmAgentId;
  label: string;
  role: string;
  at: number;
}> = [
  { id: "structure", label: "STRUCTURE", role: "RAILS / HAIRLINES", at: 0 },
  { id: "data", label: "DATA", role: "SCALE / NUMERALS", at: 600 },
  { id: "type", label: "TYPE", role: "WORDS / TRACKING", at: 1400 },
  { id: "geometry", label: "GEOMETRY", role: "APERTURE ARCS", at: 2200 },
  { id: "research", label: "RESEARCH", role: "STATION LEADERS", at: 3200 },
  { id: "signal", label: "SIGNAL", role: "PROBE / CTA", at: 4600 },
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
  const finishedRef = useRef(false);
  const activeAgentRef = useRef(0);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [running, setRunning] = useState(false);
  const [activeAgent, setActiveAgent] = useState(0);

  const staticMode = state.motion === "reduced" || state.motionOff;
  const eligible = pathname === "/" && !staticMode;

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
    if (pathname !== "/") return;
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
        const values = ["1.00", "0.75", "0.50", "0.25", "0.00"];
        values.slice(0, mobile ? 3 : 5).forEach((value, i) => {
          const text = make<SVGTextElement>("text", "data");
          text.textContent = value;
          text.setAttribute("x", String(scale.x + 26));
          text.setAttribute(
            "y",
            String(scale.y + (scale.h * i * 2) / (values.length - 1) + 3),
          );
          text.setAttribute("class", "field-swarm__numeral");
          text.style.opacity = "0";
        });
      }

      // TYPE — at most one outline rect per real word unit.
      const words = Array.from(
        document.querySelectorAll<HTMLElement>(
          '[data-swarm="name"] .kinetic__unit, [data-swarm="kicker"] .kinetic__unit, [data-swarm="discipline"] .kinetic__unit',
        ),
      ).slice(0, mobile ? 8 : 18);
      for (const word of words) {
        const rect = word.getBoundingClientRect();
        const outline = make<SVGRectElement>("rect", "type");
        outline.setAttribute("x", String(rect.left - 3));
        outline.setAttribute("y", String(rect.top - header - 3));
        outline.setAttribute("width", String(rect.width + 6));
        outline.setAttribute("height", String(rect.height + 6));
        dashed(outline);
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
