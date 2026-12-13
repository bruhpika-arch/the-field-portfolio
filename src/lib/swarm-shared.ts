/**
 * Shared swarm constants — single source for the opening choreography
 * (SwarmConstruction, CalibrationSequence, effects gate, SelectorSwarm).
 * The FIELD home moved from `/` to `/field` in V4; `/` is the selector.
 */
export const FIELD_PATH = "/field";
export const SELECTOR_PATH = "/";

/**
 * Each construction plays once per browsing session, not once per browser.
 * A permanent localStorage flag meant anyone who had ever opened the old V3
 * landing page never saw the assembly again (silently broken for returning
 * visitors). sessionStorage keeps it out of the way on internal navigation
 * while still letting a new visit open with the swarm, and both swarms keep
 * an explicit replay control.
 */
export const SWARM_SEEN_KEY = "field:swarm-seen:session";
export const SELECTOR_SWARM_SEEN_KEY = "field:selector-swarm-seen:session";

export function hasSeenSwarm(key: string = SWARM_SEEN_KEY): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export function markSwarmSeen(key: string = SWARM_SEEN_KEY): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(key, "1");
  } catch {
    // Blocked storage: the construction simply replays on the next mount.
  }
}

/** Effects-gate watchdog for the swarm hero: must exceed the full
 *  construction timeline (desktop ≈6.8s) with buffer. */
export const SWARM_WATCHDOG_MS = 9000;
/** Swarm progress at which the GSAP 3D arrival starts playing, so the
 *  instrument forms as the Engineer cursor connects (Act 03). */
export const SWARM_ARRIVAL_GATE = 0.5;
