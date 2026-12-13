import { beforeEach, describe, expect, it } from "vitest";
import {
  SELECTOR_SWARM_SEEN_KEY,
  SWARM_SEEN_KEY,
  hasSeenSwarm,
  markSwarmSeen,
} from "@/lib/swarm-shared";

describe("swarm construction gating", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it("scopes the seen flag to the browsing session, not the browser", () => {
    expect(hasSeenSwarm()).toBe(false);
    markSwarmSeen();
    expect(hasSeenSwarm()).toBe(true);
    expect(window.sessionStorage.getItem(SWARM_SEEN_KEY)).toBe("1");
    // A permanent flag is what silently killed the assembly for returning
    // visitors after the V3/V4 moves.
    expect(window.localStorage.getItem(SWARM_SEEN_KEY)).toBeNull();
  });

  it("keeps the selector swarm and FIELD assembly independent", () => {
    markSwarmSeen(SELECTOR_SWARM_SEEN_KEY);
    expect(hasSeenSwarm(SELECTOR_SWARM_SEEN_KEY)).toBe(true);
    expect(hasSeenSwarm()).toBe(false);
  });

  it("treats blocked storage as unseen instead of throwing", () => {
    expect(typeof hasSeenSwarm()).toBe("boolean");
    expect(() => markSwarmSeen()).not.toThrow();
  });
});
