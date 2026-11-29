import { describe, expect, it } from "vitest";
import { createEffectBus } from "@/lib/effect-bus";

describe("V3 effect bus", () => {
  it("keeps one hero effect active and clears it", () => {
    const bus = createEffectBus();
    bus.activate("liquid");
    expect(bus.signals.active).toBe("liquid");
    bus.activate("swarm");
    expect(bus.signals.active).toBe("swarm");
    bus.activate(null);
    expect(bus.signals.active).toBeNull();
  });

  it("decays one-shot triggers back to rest", () => {
    const bus = createEffectBus();
    bus.trigger("disintegration", 1);
    expect(bus.signals.disintegration).toBe(1);
    for (let i = 0; i < 160; i += 1) bus.advance(0.016);
    expect(bus.signals.disintegration).toBe(0);
    expect(bus.signals.time).toBeGreaterThan(1.2);
  });

  it("derives liquid strength from pointer velocity and clamps the carousel", () => {
    const bus = createEffectBus();
    bus.setLiquid(0.5, -0.5, 2, 0);
    expect(bus.signals.liquid.strength).toBeGreaterThan(0.5);
    bus.setCarouselIndex(9);
    expect(bus.signals.carouselIndex).toBe(2);
    bus.setCarouselIndex(-4);
    expect(bus.signals.carouselIndex).toBe(0);
  });
});
