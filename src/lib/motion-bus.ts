import type { MotionPhase } from "@/types";

/**
 * Shared, ref-based motion signals. This is deliberately NOT React state:
 * the scene ticker calls `advance(dt)` once per frame and every consumer
 * reads `signals` directly. Only writers below mutate it.
 */
export interface MotionSignals {
  /** Seconds since creation (delta-time accumulated, capped per frame). */
  time: number;
  /** Raw native scroll position, 0–1. */
  scrollProgress: number;
  /** Signed scroll speed in px/ms, clamped to ±4. */
  scrollVelocity: number;
  /** Damped environmental energy, 0–1 (fast attack, slow release). */
  energy: number;
  /** Current narrative band, advanced with deadband + retarget lockout. */
  phase: MotionPhase;
  /** Raw pointer target in [-1, 1]. */
  pointer: { x: number; y: number };
  /** Smoothed pointer used by camera and field refs. */
  pointerSmoothed: { x: number; y: number };
  /** True after the first fine-pointer event. */
  pointerActive: boolean;
}

export interface MotionBus {
  /** Mutable signal object; read only by consumers. */
  readonly signals: MotionSignals;
  setScroll(progress: number, velocity: number): void;
  setPointer(x: number, y: number): void;
  /** Advances damping, energy, phase and time. Called once per frame. */
  advance(dt: number): void;
  setPhase(phase: MotionPhase): void;
  reset(): void;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Scroll band edges from docs/MOTION_DIRECTION.md §2. */
const BANDS: readonly number[] = [0.06, 0.22, 0.42, 0.68, 0.86];
const DEADBAND = 0.02;
const RETARGET_MS = 180;

function phaseFor(progress: number): MotionPhase {
  let phase: MotionPhase = 0;
  for (const edge of BANDS) if (progress >= edge) phase = (phase + 1) as MotionPhase;
  return phase;
}

/** Distance from the nearest band edge, used to suppress threshold jitter. */
function edgeDistance(progress: number): number {
  let nearest = Infinity;
  for (const edge of BANDS) nearest = Math.min(nearest, Math.abs(progress - edge));
  return nearest;
}

export function createMotionBus(): MotionBus {
  const signals: MotionSignals = {
    time: 0,
    scrollProgress: 0,
    scrollVelocity: 0,
    energy: 0,
    phase: 0,
    pointer: { x: 0, y: 0 },
    pointerSmoothed: { x: 0, y: 0 },
    pointerActive: false,
  };
  let lastPhaseChange = 0;
  let stillFor = 0;

  return {
    signals,
    setScroll(progress, velocity) {
      signals.scrollProgress = clamp(progress, 0, 1);
      signals.scrollVelocity = clamp(velocity, -4, 4);
      if (Math.abs(signals.scrollVelocity) > 0.02) stillFor = 0;
    },
    setPointer(x, y) {
      signals.pointer.x = clamp(x, -1, 1);
      signals.pointer.y = clamp(y, -1, 1);
      signals.pointerActive = true;
    },
    advance(dt) {
      // Use real elapsed time for phases/damping (frame-rate independent).
      // A generous ceiling only guards against tab-suspension jumps; the old
      // 50 ms cap halved ambient phase advance on slow renderers.
      const frame = clamp(dt, 0, 0.25);
      signals.time += frame;

      // Faster release so energy is <0.02 within 800 ms of scroll stopping,
      // with a hard snap after the idle window (QA M07).
      const target = clamp(Math.abs(signals.scrollVelocity) * 0.85, 0, 1);
      stillFor = target === 0 ? stillFor + frame : 0;
      const tau = target > signals.energy ? 0.12 : 0.14;
      const k = 1 - Math.exp(-frame / tau);
      signals.energy += (target - signals.energy) * k;
      if (stillFor >= 0.8 || signals.energy < 0.001) signals.energy = 0;

      // Pointer smoothing: k = 1 - exp(-6 dt), as specified in MOTION_DIRECTION §5.
      const pk = 1 - Math.exp(-6 * frame);
      signals.pointerSmoothed.x += (signals.pointer.x - signals.pointerSmoothed.x) * pk;
      signals.pointerSmoothed.y += (signals.pointer.y - signals.pointerSmoothed.y) * pk;

      // Phase changes require a real band crossing plus a retarget lockout.
      const candidate = phaseFor(signals.scrollProgress);
      const now = Date.now();
      if (
        candidate !== signals.phase &&
        edgeDistance(signals.scrollProgress) > DEADBAND &&
        now - lastPhaseChange >= RETARGET_MS
      ) {
        signals.phase = candidate;
        lastPhaseChange = now;
      }
    },
    setPhase(phase) {
      if (phase === signals.phase) return;
      signals.phase = phase;
      lastPhaseChange = Date.now();
    },
    reset() {
      signals.time = 0;
      signals.scrollProgress = 0;
      signals.scrollVelocity = 0;
      signals.energy = 0;
      signals.phase = 0;
      signals.pointer.x = 0;
      signals.pointer.y = 0;
      signals.pointerSmoothed.x = 0;
      signals.pointerSmoothed.y = 0;
      signals.pointerActive = false;
      lastPhaseChange = 0;
      stillFor = 0;
    },
  };
}
