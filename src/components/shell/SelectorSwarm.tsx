"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { gsap } from "gsap";
import { useField } from "@/components/field-provider";
import { AgentGlyph } from "./AgentGlyph";
import {
  SELECTOR_SWARM_SEEN_KEY,
  hasSeenSwarm,
  markSwarmSeen,
} from "@/lib/swarm-shared";
import type { SwarmAgentId } from "@/types";

export const SELECTOR_REPLAY_EVENT = "field:selector-swarm-replay";

const SVG_NS = "http://www.w3.org/2000/svg";

interface MiniAgent {
  id: SwarmAgentId;
  label: string;
  color: string;
  tilt: number;
}

/** Six roles, one plate. Each agent arrives on the beat that places a real
 *  block of the title page; the rows remain clickable at every frame. */
const DESKTOP_AGENTS: ReadonlyArray<MiniAgent> = [
  { id: "structure", label: "ARCHITECT", color: "#91beb4", tilt: -8 },
  { id: "cartographer", label: "CARTOGRAPHER", color: "#a9b9bc", tilt: 5 },
  { id: "geometry", label: "GEOMETRY", color: "#91beb4", tilt: -4 },
  { id: "type", label: "TYPOGRAPHER", color: "#e6eceb", tilt: -5 },
  { id: "research", label: "NAVIGATOR", color: "#e6eceb", tilt: 4 },
  { id: "supervisor", label: "SUPERVISOR", color: "#89849f", tilt: 0 },
];
const MOBILE_AGENTS: ReadonlyArray<SwarmAgentId> = [
  "structure",
  "type",
  "research",
  "supervisor",
];

const STRIKE: Partial<Record<SwarmAgentId, number>> = {
  structure: 0.34,
  cartographer: 0.74,
  geometry: 1.06,
  type: 1.4,
  research: 1.86,
  supervisor: 2.34,
};

// Deferred so a StrictMode double-effect or a motion-only rerun cancels it on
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

const EDITABLE =
  'input, textarea, select, [contenteditable="true"], [role="textbox"]';
const INTERACTIVE =
  'a[href], button, input, textarea, select, [contenteditable="true"]';

function cssPx(name: string, fallback: number): number {
  const parsed = Number.parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue(name),
  );
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * Selector landing construction (V5). Six cursor agents draw a proxy plate
 * around the identity, the instrument and the four index rows, then assemble
 * the real elements from their staging states. The overlay is aria-hidden and
 * pointer-inert; every link is live from first paint. Once per session; the
 * plate header owns Replay. REDUCED/OFF mount nothing.
 */
export function SelectorSwarm() {
  const { state } = useField();
  const svgRef = useRef<SVGSVGElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const chipRefs = useRef<Partial<Record<SwarmAgentId, HTMLDivElement | null>>>({});
  const finishedRef = useRef(false);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [running, setRunning] = useState(false);
  const [runKey, setRunKey] = useState(0);

  const staticMode = state.motion === "reduced" || state.motionOff;
  const mobile = state.media !== "desktop";
  const agents = DESKTOP_AGENTS.filter(
    (agent) => !mobile || MOBILE_AGENTS.includes(agent.id),
  );

  const persistSeen = useCallback(() => {
    markSwarmSeen(SELECTOR_SWARM_SEEN_KEY);
  }, []);

  const clearConstructedStyles = useCallback(() => {
    const host = rootRef.current?.parentElement;
    if (!host) return;
    host
      .querySelectorAll<HTMLElement>(
        '[data-selector-part], [data-row-part], [data-selector-row], [data-selector="discipline"], [data-selector="invitation"], [data-selector="masthead"] h1 > span, [data-selector="instrument"], [data-selector="readout"], [data-selector="index"], [data-selector="index"] > div, [data-selector="direct"], [data-selector="direct"] > *',
      )
      .forEach((node) => {
        node.style.removeProperty("opacity");
        node.style.removeProperty("transform");
        node.style.removeProperty("clip-path");
      });
  }, []);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    timelineRef.current?.kill();
    timelineRef.current = null;
    if (svgRef.current) svgRef.current.replaceChildren();
    for (const chip of Object.values(chipRefs.current)) {
      if (chip) chip.style.opacity = "0";
    }
    if (rootRef.current) rootRef.current.hidden = true;
    clearConstructedStyles();
    const host = rootRef.current?.parentElement;
    host?.removeAttribute("data-constructing");
    host?.setAttribute("data-constructed", "true");
    setRunning(false);
    persistSeen();
  }, [clearConstructedStyles, persistSeen]);

  useEffect(() => {
    const onReplay = () => setRunKey((value) => value + 1);
    window.addEventListener(SELECTOR_REPLAY_EVENT, onReplay);
    return () => window.removeEventListener(SELECTOR_REPLAY_EVENT, onReplay);
  }, []);

  useEffect(() => {
    cancelPendingExitFlag();
    if (staticMode) return;
    if (hasSeenSwarm(SELECTOR_SWARM_SEEN_KEY) && runKey === 0) return;

    queueMicrotask(() =>
      setSlot(document.getElementById("field-calibration-slot")),
    );
    const svg = svgRef.current;
    const root = rootRef.current;
    if (!svg || !root) return;
    root.hidden = false;
    finishedRef.current = false;
    setRunning(true);

    const host = root.parentElement;
    host?.removeAttribute("data-constructed");
    host?.setAttribute("data-constructing", "true");

    const header = cssPx("--field-header-height", 56);
    const rail = cssPx("--field-rail-height", 52);
    const vw = window.innerWidth;
    const vh = Math.max(240, window.innerHeight - header - rail);
    svg.setAttribute("viewBox", `0 0 ${vw} ${vh}`);

    const boxOf = (selector: string) => {
      const el = document.querySelector<HTMLElement>(selector);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left, y: r.top - header, w: r.width, h: r.height };
    };

    const masthead = boxOf('[data-selector="masthead"]');
    const instrument = boxOf('[data-selector="instrument"]');
    const readout = boxOf('[data-selector="readout"]');
    const direct = boxOf('[data-selector="direct"]');
    const rows = Array.from(
      document.querySelectorAll<HTMLElement>("[data-selector-row]"),
    )
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.left, y: r.top - header, w: r.width, h: r.height };
      })
      .filter((box) => box.h > 8 && box.y < vh + 80);

    const titleEl = document.querySelector<HTMLElement>(
      '[data-selector="masthead"] h1',
    );
    const mastheadParts = {
      eyebrow:
        document.querySelector<HTMLElement>('[data-selector-part="eyebrow"]') ??
        null,
      title: titleEl,
      titleLines: titleEl
        ? Array.from(titleEl.querySelectorAll<HTMLElement>(":scope > span"))
        : [],
      discipline:
        document.querySelector<HTMLElement>('[data-selector="discipline"]') ??
        null,
      invitation:
        document.querySelector<HTMLElement>('[data-selector="invitation"]') ??
        null,
      intro:
        document.querySelector<HTMLElement>('[data-selector-part="intro"]') ??
        null,
    };
    const instrumentEl = document.querySelector<HTMLElement>(
      '[data-selector="instrument"]',
    );
    const readoutEl = document.querySelector<HTMLElement>(
      '[data-selector="readout"]',
    );
    const indexEl = document.querySelector<HTMLElement>(
      '[data-selector="index"]',
    );
    const indexHead = indexEl?.querySelector<HTMLElement>(":scope > div") ?? null;
    const rowEls = Array.from(
      document.querySelectorAll<HTMLElement>("[data-selector-row]"),
    );
    const rowParts = rowEls.map((row) => ({
      row,
      index: row.querySelector<HTMLElement>('[data-row-part="index"]'),
      title: row.querySelector<HTMLElement>('[data-row-part="title"]'),
      short: row.querySelector<HTMLElement>('[data-row-part="short"]'),
      enter: row.querySelector<HTMLElement>('[data-row-part="enter"]'),
    }));
    const directEl = document.querySelector<HTMLElement>(
      '[data-selector="direct"]',
    );

    const includedHere = DESKTOP_AGENTS.filter(
      (agent) => !mobile || MOBILE_AGENTS.includes(agent.id),
    );
    interface Meta {
      el: SVGElement;
      agent: SwarmAgentId;
      kind: "stroke" | "fade";
      len: number;
      late: number;
    }
    const metas: Meta[] = [];
    const included = new Set(includedHere.map((agent) => agent.id));
    const make = <T extends SVGElement>(
      tag: string,
      agent: SwarmAgentId,
      kind: Meta["kind"],
      late = 0,
    ): T | null => {
      if (!included.has(agent)) return null;
      const el = document.createElementNS(SVG_NS, tag) as T;
      el.setAttribute("data-agent", agent);
      el.setAttribute("vector-effect", "non-scaling-stroke");
      svg.appendChild(el);
      const meta: Meta = { el, agent, kind, len: 0, late };
      metas.push(meta);
      return el;
    };
    const dashed = (meta: Meta) => {
      const el = meta.el as unknown as SVGGeometryElement;
      let len = 0;
      try {
        len = typeof el.getTotalLength === "function" ? el.getTotalLength() : 0;
      } catch {
        len = 0;
      }
      if (!len) {
        el.setAttribute("pathLength", "100");
        len = 100;
      }
      el.setAttribute("stroke-dasharray", `${Math.ceil(len)}`);
      el.setAttribute("stroke-dashoffset", `${Math.ceil(len)}`);
      el.style.opacity = "0";
      meta.len = len;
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
      dashed(metas[metas.length - 1]);
    };
    const rect = (
      agent: SwarmAgentId,
      x: number,
      y: number,
      w: number,
      h: number,
      late = 0,
    ) => {
      const el = make<SVGRectElement>("rect", agent, "stroke", late);
      if (!el) return;
      el.setAttribute("x", String(x));
      el.setAttribute("y", String(y));
      el.setAttribute("width", String(w));
      el.setAttribute("height", String(h));
      dashed(metas[metas.length - 1]);
    };
    const circle = (
      agent: SwarmAgentId,
      cx: number,
      cy: number,
      r: number,
      late = 0,
    ) => {
      const el = make<SVGCircleElement>("circle", agent, "stroke", late);
      if (!el) return;
      el.setAttribute("cx", String(cx));
      el.setAttribute("cy", String(cy));
      el.setAttribute("r", String(r));
      dashed(metas[metas.length - 1]);
    };

    const T = mobile ? 0.72 : 1;
    const S = (value: number) => value * T;
    const strikeOf = (agent: SwarmAgentId) => S(STRIKE[agent] ?? 0.34);

    // The plate: structure owns the title block, cartographer the instrument,
    // research the four rows, geometry the corner registrations.
    if (masthead) {
      rect("structure", masthead.x - 8, masthead.y - 8, masthead.w + 16, masthead.h + 16);
    }
    if (instrument) {
      const cx = instrument.x + instrument.w / 2;
      const cy = instrument.y + instrument.h * 0.46;
      const r = Math.min(instrument.w, instrument.h) * 0.36;
      rect("cartographer", instrument.x - 6, instrument.y - 6, instrument.w + 12, instrument.h + 12);
      circle("geometry", cx, cy, r, 0.28);
      line("cartographer", instrument.x + 8, cy, instrument.x + instrument.w - 8, cy, 0.12);
      line("cartographer", cx, instrument.y + 8, cx, instrument.y + instrument.h - 8, 0.18);
      const corners: Array<readonly [number, number, number, number]> = [
        [instrument.x - 6, instrument.y - 6, 14, 14],
        [instrument.x + instrument.w + 6, instrument.y - 6, -14, 14],
        [instrument.x - 6, instrument.y + instrument.h + 6, 14, -14],
        [instrument.x + instrument.w + 6, instrument.y + instrument.h + 6, -14, -14],
      ];
      corners.forEach(([x, y, dx, dy], index) => {
        const el = make<SVGPathElement>(
          "path",
          "geometry",
          "fade",
          0.24 + index * 0.06,
        );
        if (!el) return;
        el.setAttribute("d", `M0 ${dy}V0H${dx}`);
        el.setAttribute("transform", `translate(${x} ${y})`);
        el.style.opacity = "0";
      });
    }
    rows.forEach((row, index) => {
      const el = make<SVGRectElement>("rect", "research", "stroke", index * 0.1);
      if (!el) return;
      el.setAttribute("x", String(row.x - 4));
      el.setAttribute("y", String(row.y - 2));
      el.setAttribute("width", String(row.w + 8));
      el.setAttribute("height", String(row.h + 4));
      dashed(metas[metas.length - 1]);
    });
    if (direct) {
      line("supervisor", direct.x, direct.y - 4, direct.x + Math.min(direct.w, 460), direct.y - 4);
    }
    if (readout) {
      line("supervisor", readout.x, readout.y + readout.h + 6, readout.x + readout.w, readout.y + readout.h + 6, 0.12);
    }

    const tl = gsap.timeline({ paused: true, onComplete: () => finish() });
    timelineRef.current = tl;

    const route = (
      agent: MiniAgent,
      entry: readonly [number, number],
      target: readonly [number, number],
      exitTo: readonly [number, number],
      strike: number,
    ) => {
      const chip = chipRefs.current[agent.id];
      if (!chip) return;
      const LEAD = 0.62;
      const t0 = Math.max(0, strike - LEAD * T);
      const dx = target[0] - entry[0];
      const dy = target[1] - entry[1];
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const staging: readonly [number, number] = [
        target[0] - ux * 84,
        target[1] - uy * 84,
      ];
      const pull: readonly [number, number] = [
        target[0] - ux * 104,
        target[1] - uy * 104,
      ];
      gsap.set(chip, {
        x: entry[0],
        y: entry[1],
        opacity: 0,
        rotation: agent.tilt,
      });
      tl.fromTo(
        chip,
        { x: entry[0], y: entry[1], opacity: 0, rotation: agent.tilt },
        {
          x: staging[0],
          y: staging[1],
          opacity: 1,
          duration: 0.34 * T,
          ease: "power3.out",
        },
        t0,
      );
      tl.to(
        chip,
        { x: pull[0], y: pull[1], duration: 0.14 * T, ease: "power2.in" },
        t0 + 0.34 * T,
      );
      tl.to(
        chip,
        {
          x: target[0],
          y: target[1],
          rotation: 0,
          duration: 0.18 * T,
          ease: "back.out(1.6)",
        },
        t0 + 0.48 * T,
      );
      tl.to(
        chip,
        {
          x: exitTo[0],
          y: exitTo[1],
          opacity: 0,
          duration: 0.44 * T,
          ease: "power2.in",
        },
        strike + 0.3 * T,
      );
    };

    const arch = DESKTOP_AGENTS[0];
    const cart = DESKTOP_AGENTS[1];
    const geo = DESKTOP_AGENTS[2];
    const type = DESKTOP_AGENTS[3];
    const nav = DESKTOP_AGENTS[4];
    const sup = DESKTOP_AGENTS[5];

    if (masthead) {
      route(arch, [-26, -18], [masthead.x - 8, masthead.y - 8], [-34, 42], strikeOf("structure"));
    }
    if (instrument) {
      route(
        cart,
        [vw + 24, vh * 0.16],
        [instrument.x + instrument.w - 8, instrument.y + 10],
        [vw + 30, vh * 0.1],
        strikeOf("cartographer"),
      );
      route(
        geo,
        [vw + 20, vh * 0.72],
        [instrument.x + instrument.w - 18, instrument.y + instrument.h - 18],
        [vw + 28, vh * 0.84],
        strikeOf("geometry"),
      );
    }
    route(type, [-24, vh * 0.48], [8, masthead ? masthead.y + masthead.h - 22 : vh * 0.5], [-30, vh * 0.42], strikeOf("type"));
    if (rows[0]) {
      route(nav, [-24, vh * 0.74], [rows[0].x - 4, rows[0].y + rows[0].h / 2], [-30, vh * 0.8], strikeOf("research"));
    }
    if (readout) {
      route(sup, [vw * 0.76, -22], [readout.x + 4, readout.y + readout.h - 4], [vw - 24, -26], strikeOf("supervisor"));
    }

    for (const meta of metas) {
      const base = strikeOf(meta.agent);
      if (meta.kind === "stroke") {
        tl.fromTo(
          meta.el,
          { strokeDashoffset: meta.len, opacity: 0 },
          {
            strokeDashoffset: 0,
            opacity: 1,
            duration: 0.5 * T,
            ease: "power2.inOut",
          },
          base + meta.late * T,
        );
      } else {
        tl.fromTo(
          meta.el,
          { opacity: 0 },
          { opacity: 1, duration: 0.22 * T, ease: "power1.out" },
          base + meta.late * T,
        );
      }
    }

    // Real elements. The title stays partially legible from the first frame.
    const m = strikeOf("structure");
    if (mastheadParts.eyebrow) {
      tl.fromTo(
        mastheadParts.eyebrow,
        { opacity: 0.2, y: 8 },
        { opacity: 1, y: 0, duration: 0.3 * T, ease: "power2.out" },
        m,
      );
    }
    mastheadParts.titleLines.forEach((lineEl, index) => {
      tl.fromTo(
        lineEl,
        { opacity: 0.18, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.46 * T,
          ease: "power3.out",
        },
        m + (0.04 + index * 0.07) * T,
      );
    });

    if (mastheadParts.discipline) {
      tl.fromTo(
        mastheadParts.discipline,
        { opacity: 0.2, y: 10 },
        { opacity: 1, y: 0, duration: 0.32 * T, ease: "power2.out" },
        strikeOf("type"),
      );
    }
    if (mastheadParts.invitation) {
      tl.fromTo(
        mastheadParts.invitation,
        { opacity: 0.2, y: 10 },
        { opacity: 1, y: 0, duration: 0.32 * T, ease: "power2.out" },
        strikeOf("type") + 0.06 * T,
      );
    }
    if (mastheadParts.intro) {
      tl.fromTo(
        mastheadParts.intro,
        { opacity: 0.2, y: 8 },
        { opacity: 1, y: 0, duration: 0.3 * T, ease: "power2.out" },
        strikeOf("type") + 0.12 * T,
      );
    }

    if (instrumentEl) {
      tl.fromTo(
        instrumentEl,
        { opacity: 0.35, clipPath: "inset(0 0 100% 0)" },
        {
          opacity: 1,
          clipPath: "inset(0 0 0% 0)",
          duration: 0.62 * T,
          ease: "power2.inOut",
        },
        strikeOf("cartographer"),
      );
    }

    if (indexHead) {
      tl.fromTo(
        indexHead,
        { opacity: 0.2, y: 6 },
        { opacity: 1, y: 0, duration: 0.26 * T, ease: "power2.out" },
        strikeOf("research"),
      );
    }

    rowParts.forEach((parts, index) => {
      const base = S(STRIKE.research ?? 1.86) + index * 0.09 * T;
      tl.fromTo(
        parts.row,
        { opacity: 0.16, clipPath: "inset(0 0 100% 0)" },
        {
          opacity: 1,
          clipPath: "inset(0 0 0% 0)",
          duration: 0.42 * T,
          ease: "power2.inOut",
        },
        base,
      );
      if (parts.index) {
        tl.fromTo(
          parts.index,
          { opacity: 0.2, x: -4 },
          { opacity: 1, x: 0, duration: 0.24 * T, ease: "power2.out" },
          base + 0.08 * T,
        );
      }
      if (parts.title) {
        tl.fromTo(
          parts.title,
          { opacity: 0.2, x: -8 },
          { opacity: 1, x: 0, duration: 0.34 * T, ease: "power3.out" },
          base + 0.12 * T,
        );
      }
      if (parts.short) {
        tl.fromTo(
          parts.short,
          { opacity: 0.2 },
          { opacity: 1, duration: 0.26 * T, ease: "power2.out" },
          base + 0.2 * T,
        );
      }
      if (parts.enter) {
        tl.fromTo(
          parts.enter,
          { opacity: 0.2, x: -4 },
          { opacity: 1, x: 0, duration: 0.24 * T, ease: "power2.out" },
          base + 0.24 * T,
        );
      }
    });

    if (readoutEl) {
      tl.fromTo(
        readoutEl,
        { opacity: 0.2, y: 10 },
        { opacity: 1, y: 0, duration: 0.3 * T, ease: "power2.out" },
        strikeOf("supervisor"),
      );
    }
    if (directEl) {
      tl.fromTo(
        directEl,
        { opacity: 0.2 },
        { opacity: 1, duration: 0.24 * T, ease: "power2.out" },
        strikeOf("supervisor") + 0.06 * T,
      );
      tl.fromTo(
        Array.from(directEl.children),
        { opacity: 0.2, y: 6 },
        {
          opacity: 1,
          y: 0,
          duration: 0.24 * T,
          stagger: 0.03 * T,
          ease: "power2.out",
        },
        strikeOf("supervisor") + 0.1 * T,
      );
    }

    if (metas.length) {
      tl.to(
        metas.map((meta) => meta.el),
        { opacity: 0, duration: 0.3 * T, stagger: 0.012 * T },
        S(2.9),
      );
    }
    tl.seek(0);
    tl.play();

    const onTouch = (event: PointerEvent) => {
      if (event.pointerType === "touch") finish();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || finishedRef.current) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest?.(EDITABLE)) return;
      if (event.key === "Enter" && target?.closest?.(INTERACTIVE)) return;
      if (event.key === "Escape" || event.key === "Enter") finish();
    };
    const onResize = () => finish();
    const onPageHide = () => {
      if (!finishedRef.current) persistSeen();
    };
    window.addEventListener("pointerdown", onTouch, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    window.addEventListener("pagehide", onPageHide);

    return () => {
      window.removeEventListener("pointerdown", onTouch);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pagehide", onPageHide);
      timelineRef.current?.kill();
      timelineRef.current = null;
      svg.replaceChildren();
      root.hidden = true;
      setRunning(false);
      clearConstructedStyles();
      // A preference change (or route exit) can cancel the run before it
      // completes; never leave the page advertising construction that is not
      // happening.
      host?.removeAttribute("data-constructing");
      if (!finishedRef.current) scheduleExitFlag(persistSeen);
    };
  }, [clearConstructedStyles, finish, mobile, persistSeen, runKey, staticMode]);

  if (staticMode) return null;

  return (
    <>
      <div ref={rootRef} className="field-swarm" hidden aria-hidden="true" data-running={running}>
        <svg ref={svgRef} className="field-swarm__proxies" aria-hidden="true" focusable="false" />
        {agents.map((agent) => (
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
            <span className="field-swarm__cursor-label">{agent.label}</span>
          </div>
        ))}
      </div>
      {running && slot
        ? createPortal(
            <button
              type="button"
              className="field-swarm__skip"
              onClick={finish}
              aria-label="Skip selector construction"
            >
              <span className="field-swarm__skip-long">SKIP</span>
              <span className="field-swarm__skip-short">SKIP</span>
            </button>,
            slot,
          )
        : null}
    </>
  );
}
