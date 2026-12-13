import type { EffectBus, EffectSnapshot } from "@/lib/effect-bus";
import { SWARM_WATCHDOG_MS } from "@/lib/swarm-shared";
import type { V3EffectId } from "@/types";

/** Advisory cross-domain event name from docs/V3_CONTRACTS.md §Shared effect bus. */
export const EFFECT_EVENT = "field:v3-effect";

export interface EffectEventDetail {
  id: V3EffectId;
  action: "start" | "end" | "replay";
  value?: number;
}

/** FX-02 is the ambient camera layer beneath the heroes, never a hero itself. */
const HERO_EFFECTS: ReadonlySet<V3EffectId> = new Set<V3EffectId>([
  "liquid",
  "momentum",
  "disintegration",
  "genie",
  "flip",
  "tunnel",
  "clip",
  "carousel",
  "swarm",
]);

/** A deliberate handoff may overlap two effects for at most 200 ms. */
const HANDOFF_MS = 200;

export interface GateSnapshot extends EffectSnapshot {
  /** The hero currently allowed on stage (bus `active` mirror). */
  current: V3EffectId | null;
  /** True while a previous effect's visual tail is inside the handoff window. */
  handoff: boolean;
  eventCount: number;
  lastEvent: EffectEventDetail | null;
}

/**
 * Thin staging gate over the manager-owned effect bus. It never animates a
 * property (GSAP owns scene/camera, anime.js owns interface); it only
 * activates one hero at a time, forwards one-shot triggers and exposes a QA
 * snapshot. DOM components dispatch events; this helper listens.
 */
export interface EffectsGate {
  readonly bus: EffectBus;
  start(id: V3EffectId, value?: number): void;
  end(id: V3EffectId): void;
  replay(id: V3EffectId, value?: number): void;
  handle(detail: EffectEventDetail): void;
  /** Adds the window listener; returns a detach function (full teardown). */
  attach(): () => void;
  /** Ends the current hero unconditionally (navigation/handoff safety). */
  endAll(): void;
  isCurrent(id: V3EffectId): boolean;
  snapshot(): GateSnapshot;
}

const isHero = (id: V3EffectId) => HERO_EFFECTS.has(id);

export function dispatchEffect(
  id: V3EffectId,
  action: EffectEventDetail["action"],
  value?: number,
): void {
  if (typeof window === "undefined") return;
  const detail: EffectEventDetail = value === undefined ? { id, action } : { id, action, value };
  window.dispatchEvent(new CustomEvent<EffectEventDetail>(EFFECT_EVENT, { detail }));
}

export function createEffectsGate(bus: EffectBus): EffectsGate {
  let current: V3EffectId | null = null;
  let lastStartAt = -Infinity;
  let handoffUntil = 0;
  let eventCount = 0;
  let lastEvent: EffectEventDetail | null = null;
  let watchdog: ReturnType<typeof setTimeout> | null = null;
  const timers = new Set<ReturnType<typeof setTimeout>>();

  const clearTimers = () => {
    if (watchdog) clearTimeout(watchdog);
    watchdog = null;
    timers.forEach((timer) => clearTimeout(timer));
    timers.clear();
  };

  const gate: EffectsGate = {
    bus,
    start(id, value) {
      const now = Date.now();
      if (!isHero(id)) {
        // Ambient layers (FX-02) and pure DOM mirrors do not take the hero slot.
        bus.trigger(id, value ?? 1);
        return;
      }
      if (current && current !== id) {
        // Deactivate the previous hero before activating the next. Its visual
        // tail (bus one-shot damping) may overlap only inside the handoff window.
        const previous = current;
        bus.activate(null);
        // Advisory end so scene consumers always tear down the old hero instead
        // of leaving an invisible hit plane or a stuck canvas on stage.
        // Momentum already emits its own paired end on release; skip a second
        // advisory end for it (duplicate at the same millisecond). The swarm
        // likewise owns its long timeline and emits its own completion —
        // an advisory end would read as completion in SwarmBridge.
        if (previous !== "momentum" && previous !== "swarm") {
          dispatchEffect(previous, "end");
        }
        if (now - lastStartAt <= HANDOFF_MS) {
          handoffUntil = now + HANDOFF_MS;
          const timer = setTimeout(() => {
            handoffUntil = 0;
            timers.delete(timer);
          }, HANDOFF_MS);
          timers.add(timer);
        } else {
          handoffUntil = 0;
        }
      }
      current = id;
      lastStartAt = now;
      bus.activate(id);
      // One-shot triggers default to full strength when the advisory event
      // carries no explicit value (e.g. PROBE / DISPERSE, phase genie).
      bus.trigger(id, value ?? 1);
      // A hero is never allowed to stay active forever (V03/V11 ghost hero).
      // The swarm construction is a multi-second choreography by design, so
      // it gets its own longer watchdog (still bounded, still self-ending).
      if (watchdog) clearTimeout(watchdog);
      watchdog = setTimeout(
        () => {
          if (current === id) gate.end(id);
          watchdog = null;
        },
        id === "swarm" ? SWARM_WATCHDOG_MS : 1800,
      );
    },
    end(id) {
      if (current === id) {
        current = null;
        if (watchdog) clearTimeout(watchdog);
        watchdog = null;
        bus.activate(null);
      }
    },
    replay(id, value) {
      gate.end(id);
      gate.start(id, value ?? 1);
    },
    handle(detail) {
      if (!detail || !detail.id) return;
      eventCount += 1;
      lastEvent = { ...detail };
      switch (detail.action) {
        case "start":
          gate.start(detail.id, detail.value);
          break;
        case "end":
          gate.end(detail.id);
          break;
        case "replay":
          gate.replay(detail.id, detail.value);
          break;
        default:
          break;
      }
    },
    attach() {
      if (typeof window === "undefined") return () => undefined;
      const listener = (event: Event) => {
        gate.handle((event as CustomEvent<EffectEventDetail>).detail);
      };
      const onLeave = () => {
        if (document.hidden) gate.endAll();
      };
      window.addEventListener(EFFECT_EVENT, listener);
      window.addEventListener("pagehide", gate.endAll);
      document.addEventListener("visibilitychange", onLeave);
      return () => {
        window.removeEventListener(EFFECT_EVENT, listener);
        window.removeEventListener("pagehide", gate.endAll);
        document.removeEventListener("visibilitychange", onLeave);
        gate.endAll();
      };
    },
    endAll() {
      clearTimers();
      current = null;
      bus.activate(null);
    },
    isCurrent(id) {
      return current === id;
    },
    snapshot() {
      return {
        ...bus.snapshot(),
        current,
        handoff: Date.now() < handoffUntil,
        eventCount,
        lastEvent: lastEvent ? { ...lastEvent } : null,
      };
    },
  };

  return gate;
}
