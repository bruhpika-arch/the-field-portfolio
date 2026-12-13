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
  at: number;
  tilt: number;
}

const DESKTOP_AGENTS: ReadonlyArray<MiniAgent> = [
  { id: "structure", label: "ARCHITECT", color: "#91beb4", at: 0.3, tilt: -8 },
  { id: "type", label: "TYPOGRAPHER", color: "#e6eceb", at: 1.15, tilt: -4 },
  { id: "research", label: "NAVIGATOR", color: "#91beb4", at: 1.95, tilt: 6 },
  { id: "supervisor", label: "SUPERVISOR", color: "#89849F", at: 2.55, tilt: 0 },
];
const MOBILE_AGENTS: ReadonlyArray<SwarmAgentId> = ["structure", "supervisor"];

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
 * Selector landing construction (Swarm Construction §9, lite): four cursor
 * agents travel the masthead and portal edges, drawing the same palette
 * proxy strokes as the FIELD swarm. Content, portals and links are in the
 * DOM from first paint and fully clickable throughout; the overlay is
 * aria-hidden and pointer-inert. Once per browsing session (own key, so the
 * FIELD swarm keeps its own flag); Replay construction in the selector
 * masthead replays it. REDUCED/OFF mount nothing (static settings hide the
 * proxy layer globally, and the replay control reports that state).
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

  /** Release the build's staging transforms so hover/focus states and CSS
   *  transitions behave exactly as if no construction had run. */
  const clearConstructedStyles = useCallback(() => {
    const host = rootRef.current?.parentElement;
    if (!host) return;
    host
      .querySelectorAll<HTMLElement>(
        '[data-selector-part], [data-portal-part], [data-selector-portal], [data-selector="discipline"], [data-selector="invitation"], [data-selector="masthead"] h1, [data-selector="direct"], [data-selector="direct"] > *',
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
    // A new mount cancels any flag scheduled by the previous cleanup.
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

    // The selector owns the first-visit build: freeze its CSS arrival so the
    // cards assemble once, under the agents, instead of pre-arriving.
    const host = root.parentElement;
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
    const invitation = boxOf('[data-selector="invitation"]');
    const discipline = boxOf('[data-selector="discipline"]');
    const direct = boxOf('[data-selector="direct"]');
    const portals = Array.from(
      document.querySelectorAll<HTMLElement>("[data-selector-portal]"),
    )
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.left, y: r.top - header, w: r.width, h: r.height };
      })
      .filter((b) => b.y > 8 && b.y < vh - 8);

    // Real page elements the agents assemble (all already in the DOM).
    const mastheadEl = document.querySelector<HTMLElement>(
      '[data-selector="masthead"]',
    );
    const mastheadParts = {
      eyebrow:
        mastheadEl?.querySelector<HTMLElement>(
          '[data-selector-part="eyebrow"]',
        ) ?? null,
      title: mastheadEl?.querySelector<HTMLElement>("h1") ?? null,
      discipline: document.querySelector<HTMLElement>(
        '[data-selector="discipline"]',
      ),
      invitation: document.querySelector<HTMLElement>(
        '[data-selector="invitation"]',
      ),
      intro:
        mastheadEl?.querySelector<HTMLElement>('[data-selector-part="intro"]') ??
        null,
    };
    const cards = Array.from(
      document.querySelectorAll<HTMLElement>("[data-selector-portal]"),
    );
    const cardParts = cards.map((card) => ({
      card,
      index: card.querySelector<HTMLElement>('[data-portal-part="index"]'),
      scene: card.querySelector<HTMLElement>('[data-portal-part="scene"]'),
      title: card.querySelector<HTMLElement>('[data-portal-part="title"]'),
      short: card.querySelector<HTMLElement>('[data-portal-part="short"]'),
      description: card.querySelector<HTMLElement>(
        '[data-portal-part="description"]',
      ),
      enter: card.querySelector<HTMLElement>('[data-portal-part="enter"]'),
    }));
    const directEl = document.querySelector<HTMLElement>(
      '[data-selector="direct"]',
    );

    const includedHere = DESKTOP_AGENTS.filter(
      (agent) => !mobile || MOBILE_AGENTS.includes(agent.id),
    );
    interface Meta { el: SVGElement; agent: SwarmAgentId; kind: "stroke" | "fade"; len: number; late: number }
    const metas: Meta[] = [];
    const included = new Set(includedHere.map((a) => a.id));
    const make = <T extends SVGElement>(tag: string, agent: SwarmAgentId, kind: Meta["kind"], late = 0): T | null => {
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
    const line = (agent: SwarmAgentId, x1: number, y1: number, x2: number, y2: number, late = 0) => {
      const el = make<SVGLineElement>("line", agent, "stroke", late);
      if (!el) return;
      el.setAttribute("x1", String(x1));
      el.setAttribute("x2", String(x2));
      el.setAttribute("y1", String(y1));
      el.setAttribute("y2", String(y2));
      dashed(metas[metas.length - 1]);
    };
    const rect = (agent: SwarmAgentId, x: number, y: number, w: number, h: number, late = 0) => {
      const el = make<SVGRectElement>("rect", agent, "stroke", late);
      if (!el) return;
      el.setAttribute("x", String(x));
      el.setAttribute("y", String(y));
      el.setAttribute("width", String(w));
      el.setAttribute("height", String(h));
      dashed(metas[metas.length - 1]);
    };

    const T = mobile ? 0.7 : 1;
    /** Normalised strike/build clock (seconds at T = 1). */
    const STRIKE: Partial<Record<SwarmAgentId, number>> = {
      structure: 0.62,
      type: 1.18,
      research: 1.72,
      supervisor: 2.26,
    };
    const S = (value: number) => value * T;
    const cardBuildTime = (i: number) =>
      i < 2 ? 1.18 + i * 0.22 : 1.72 + (i - 2) * 0.22;
    const cardAgent = (i: number): SwarmAgentId =>
      mobile ? (i < 2 ? "structure" : "supervisor") : i < 2 ? "type" : "research";
    const strikeOf = (agent: SwarmAgentId) => S(STRIKE[agent] ?? 0.62);

    // Geometry: the agents draw a frame around the block they assemble.
    if (masthead) {
      rect("structure", masthead.x - 8, masthead.y - 8, masthead.w + 16, masthead.h + 16);
    }
    portals.forEach((portal, i) => {
      const agent = cardAgent(i);
      const late = cardBuildTime(i) - (STRIKE[agent] ?? 0.62);
      rect(agent, portal.x - 5, portal.y - 5, portal.w + 10, portal.h + 10, late);
    });
    if (invitation) {
      line("type", invitation.x, invitation.y + invitation.h - 2, invitation.x + invitation.w, invitation.y + invitation.h - 2);
    }
    if (discipline) {
      line("type", discipline.x, discipline.y + discipline.h - 2, discipline.x + discipline.w, discipline.y + discipline.h - 2, 0.3);
    }
    if (direct) {
      line("supervisor", direct.x, direct.y + direct.h - 2, direct.x + Math.min(direct.w, 420), direct.y + direct.h - 2);
    }
    if (masthead) {
      line("supervisor", masthead.x - 12, masthead.y + masthead.h + 10, masthead.x + masthead.w + 12, masthead.y + masthead.h + 10);
    }
    const firstPortal = portals[0];
    if (firstPortal) {
      const corners: Array<readonly [number, number, number, number]> = [
        [firstPortal.x - 5, firstPortal.y - 5, 12, 12],
        [firstPortal.x + firstPortal.w + 5, firstPortal.y - 5, -12, 12],
      ];
      corners.forEach(([x, y, dx, dy], i) => {
        const el = make<SVGPathElement>("path", cardAgent(0), "fade", cardBuildTime(0) - (STRIKE[cardAgent(0)] ?? 0.62) + 0.1 + i * 0.08);
        if (!el) return;
        el.setAttribute("d", `M0 ${dy}V0H${dx}`);
        el.setAttribute("transform", `translate(${x} ${y})`);
        el.style.opacity = "0";
      });
    }

    const tl = gsap.timeline({
      paused: true,
      onComplete: () => finish(),
    });
    timelineRef.current = tl;

    /** Travel to the strike point, arriving exactly on the build beat. */
    const LEAD = 0.66;
    const route = (
      agent: MiniAgent,
      entry: readonly [number, number],
      target: readonly [number, number],
      exitTo: readonly [number, number],
      strike: number,
    ) => {
      const chip = chipRefs.current[agent.id];
      if (!chip) return;
      const t0 = Math.max(0, strike - LEAD * T);
      const dx = target[0] - entry[0];
      const dy = target[1] - entry[1];
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const staging: readonly [number, number] = [target[0] - ux * 80, target[1] - uy * 80];
      const pull: readonly [number, number] = [target[0] - ux * 100, target[1] - uy * 100];
      gsap.set(chip, { x: entry[0], y: entry[1], opacity: 0, rotation: agent.tilt });
      tl.fromTo(chip, { x: entry[0], y: entry[1], opacity: 0, rotation: agent.tilt },
        { x: staging[0], y: staging[1], opacity: 1, duration: 0.34 * T, ease: "power3.out" }, t0);
      tl.to(chip, { x: pull[0], y: pull[1], duration: 0.14 * T, ease: "power2.in" }, t0 + 0.34 * T);
      tl.to(chip, { x: target[0], y: target[1], rotation: 0, duration: 0.18 * T, ease: "back.out(1.6)" }, t0 + 0.48 * T);
      tl.to(chip, { x: exitTo[0], y: exitTo[1], opacity: 0, duration: 0.42 * T, ease: "power2.in" }, strike + 0.28 * T);
    };

    const arch = DESKTOP_AGENTS[0];
    const sup = DESKTOP_AGENTS[3];
    const type = DESKTOP_AGENTS[1];
    const nav = DESKTOP_AGENTS[2];
    if (masthead) {
      route(arch, [-24, -16], [masthead.x - 8, masthead.y - 8], [-30, 40], strikeOf("structure"));
    }
    if (firstPortal) {
      route(type, [-24, vh * 0.52], [firstPortal.x - 5, firstPortal.y - 5], [-30, vh * 0.4], strikeOf("type"));
    }
    const thirdPortal = portals[2];
    if (thirdPortal) {
      route(nav, [vw + 24, vh * 0.42], [thirdPortal.x - 5, thirdPortal.y - 5], [vw + 30, vh * 0.3], strikeOf("research"));
    }
    if (direct) {
      route(sup, [vw * 0.82, -20], [direct.x + 4, direct.y + direct.h - 2], [vw + 24, -20], strikeOf("supervisor"));
    }

    // Frame strokes draw as each agent arrives.
    for (const meta of metas) {
      const base = strikeOf(meta.agent);
      if (meta.kind === "stroke") {
        tl.fromTo(meta.el,
          { strokeDashoffset: meta.len, opacity: 0 },
          { strokeDashoffset: 0, opacity: 1, duration: 0.5 * T, ease: "power2.inOut" },
          base + meta.late * T);
      } else {
        tl.fromTo(meta.el, { opacity: 0 },
          { opacity: 1, duration: 0.22 * T, ease: "power1.out" },
          base + meta.late * T);
      }
    }

    // Masthead assembles under the ARCHITECT.
    const m = strikeOf("structure");
    if (mastheadParts.eyebrow) {
      tl.fromTo(mastheadParts.eyebrow, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.3 * T, ease: "power2.out" }, m);
    }
    if (mastheadParts.title) {
      tl.fromTo(mastheadParts.title, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.5 * T, ease: "power3.out" }, m + 0.05 * T);
    }
    if (mastheadParts.discipline) {
      tl.fromTo(mastheadParts.discipline, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.34 * T, ease: "power2.out" }, m + 0.16 * T);
    }
    if (mastheadParts.invitation) {
      tl.fromTo(mastheadParts.invitation, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.34 * T, ease: "power2.out" }, m + 0.22 * T);
    }
    if (mastheadParts.intro) {
      tl.fromTo(mastheadParts.intro, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.34 * T, ease: "power2.out" }, m + 0.3 * T);
    }

    // Portal cards assemble panel by panel: frame, scene, then the text stack.
    cardParts.forEach((parts, i) => {
      const base = S(cardBuildTime(i));
      const ease = "power2.out";
      tl.fromTo(parts.card,
        { clipPath: "inset(0 0 100% 0)", opacity: 0.25 },
        { clipPath: "inset(0 0 0% 0)", opacity: 1, duration: 0.46 * T, ease: "power2.inOut" },
        base);
      if (parts.index) {
        tl.fromTo(parts.index, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.24 * T, ease }, base + 0.05 * T);
      }
      if (parts.scene) {
        tl.fromTo(parts.scene,
          { clipPath: "inset(0 100% 0 0)", opacity: 0.2 },
          { clipPath: "inset(0 0% 0 0)", opacity: 1, duration: 0.4 * T, ease: "power2.inOut" },
          base + 0.08 * T);
      }
      if (parts.title) {
        tl.fromTo(parts.title, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.3 * T, ease }, base + 0.14 * T);
      }
      if (parts.short) {
        tl.fromTo(parts.short, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.26 * T, ease }, base + 0.22 * T);
      }
      if (parts.description) {
        tl.fromTo(parts.description, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3 * T, ease }, base + 0.28 * T);
      }
      if (parts.enter) {
        tl.fromTo(parts.enter, { opacity: 0, x: -6 }, { opacity: 1, x: 0, duration: 0.26 * T, ease }, base + 0.34 * T);
      }
    });

    // Footer is the SUPERVISOR's sign-off.
    const f = strikeOf("supervisor");
    if (directEl) {
      tl.fromTo(directEl, { opacity: 0 }, { opacity: 1, duration: 0.24 * T, ease: "power2.out" }, f);
      tl.fromTo(Array.from(directEl.children),
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.26 * T, stagger: 0.035 * T, ease: "power2.out" },
        f + 0.05 * T);
    }

    if (metas.length) {
      tl.to(metas.map((meta) => meta.el), { opacity: 0, duration: 0.32 * T, stagger: 0.012 * T }, S(2.82));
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
      // Real unmount/navigation away settles the flag; motion-only reruns
      // cancel it on their immediate next mount.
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
