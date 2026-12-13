// @vitest-environment node
import { describe, expect, it } from "vitest";
import { runPostQuantumEnvelope } from "@/lib/post-quantum";

describe("post-quantum envelope", () => {
  it("round-trips a sealed message and fingerprints it", async () => {
    const result = await runPostQuantumEnvelope("integrity check 123");
    expect(result.plaintextMatch).toBe(true);
    expect(result.fingerprint).toMatch(/^[0-9a-f]{96}$/);
    expect(result.publicKeyBytes).toBeGreaterThan(0);
    expect(result.capsuleBytes).toBeGreaterThan(0);
    expect(result.payloadBytes).toBeGreaterThan("integrity check 123".length);
    expect(result.suite.length).toBeGreaterThan(0);
    // The suite label must never claim PQ when the classical fallback ran.
    if (!result.postQuantum) {
      expect(result.suite).toContain("classical fallback");
    }
  });

  it("uses fresh keys per run (fingerprints differ)", async () => {
    const first = await runPostQuantumEnvelope("same plaintext");
    const second = await runPostQuantumEnvelope("same plaintext");
    expect(first.fingerprint).not.toBe(second.fingerprint);
    expect(first.plaintextMatch).toBe(true);
    expect(second.plaintextMatch).toBe(true);
  });
});
