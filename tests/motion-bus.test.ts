import { describe, expect, it } from "vitest";
import { createMotionBus } from "@/lib/motion-bus";

describe("shared motion bus", () => {
  it("raises energy quickly under scroll and clears it within 800 ms", () => {
    const bus = createMotionBus();
    bus.setScroll(0.4, 2);
    for (let i = 0; i < 10; i += 1) bus.advance(0.016);
    expect(bus.signals.energy).toBeGreaterThan(0.5);

    bus.setScroll(0.4, 0);
    for (let i = 0; i < 50; i += 1) bus.advance(0.016);
    expect(bus.signals.energy).toBeLessThan(0.02);
  });

  it("advances real elapsed time even at low frame rates", () => {
    const bus = createMotionBus();
    for (let i = 0; i < 5; i += 1) bus.advance(0.1);
    expect(bus.signals.time).toBeGreaterThan(0.45);
  });

  it("changes phase only after a real band crossing", () => {
    const bus = createMotionBus();
    bus.setScroll(0.22, 0);
    bus.advance(0.016);
    // Sitting exactly on an edge must not oscillate the phase.
    expect(bus.signals.phase).toBe(0);
    bus.setScroll(0.3, 0);
    bus.advance(0.016);
    expect(bus.signals.phase).toBe(2);
  });
});
