"use client";

/**
 * MOTION LAB (brief §4) — ten isolated FX prototypes with transport controls.
 * Each card is independently replayable/resettable, has a reduced-motion
 * preview (final state, no loop) and a live frame-rate readout while playing.
 * These are approval prototypes; the integrated effects live in the real
 * routes (`/`, `/research`, inspector) and reuse the same buses/gates.
 */
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { PostQuantumPanel } from "./PostQuantumPanel";
import styles from "./motion-lab.module.css";

interface DemoProps {
  playing: boolean;
  reduced: boolean;
  runKey: number;
}

type DemoComponent = (props: DemoProps) => React.ReactNode;

const WAYPOINTS = [
  "WP0 — Threshold",
  "WP1 — Approach",
  "WP2 — Between structures",
  "WP3 — Stations",
  "WP4 — Pullback",
  "WP5 — Signal",
] as const;

/* ------------------------------------------------------------------ FX-01 */
function LiquidDemo({ reduced }: DemoProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const strengthRef = useRef<HTMLSpanElement>(null);
  const last = useRef<{ x: number; y: number; t: number } | null>(null);

  const onMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reduced) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    const layer = layerRef.current;
    if (layer) {
      layer.style.clipPath = `circle(92px at ${x.toFixed(1)}% ${y.toFixed(1)}%)`;
    }
    const prev = last.current;
    const now = performance.now();
    if (prev && strengthRef.current) {
      const velocity = Math.hypot(x - prev.x, y - prev.y) / Math.max(1, now - prev.t);
      strengthRef.current.textContent = `velocity ${(velocity * 10).toFixed(1)}`;
    }
    last.current = { x, y, t: now };
  };

  return (
    <div
      className={styles.demoFill}
      onPointerMove={onMove}
      style={{ touchAction: "none" }}
      role="img"
      aria-label="Liquid cursor reveal prototype: moving the pointer reveals a hidden layer through a soft lens."
    >
      <div className={`${styles.centerText} ${styles.liquidBase}`}>
        <span className={styles.mono}>Aperture surface — rest state</span>
      </div>
      <div
        ref={layerRef}
        className={styles.liquidLayer}
        style={reduced ? { clipPath: "none" } : undefined}
      >
        <span className={styles.mono}>Hidden layer revealed</span>
      </div>
      <span
        ref={strengthRef}
        className={styles.mono}
        style={{ position: "absolute", left: "1rem", bottom: "0.75rem", color: "var(--alloy)" }}
      >
        velocity 0.0
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ FX-02 */
function FlythroughDemo({ playing, reduced, runKey }: DemoProps) {
  const pathRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!playing || reduced) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = ((now - start) % 8000) / 8000;
      setProgress(t < 0.5 ? t * 2 : 2 - t * 2);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, reduced, runKey]);

  useEffect(() => {
    const path = pathRef.current;
    const dot = dotRef.current;
    if (!path || !dot) return;
    const length = path.getTotalLength();
    const point = path.getPointAtLength(length * (reduced ? 0.5 : progress));
    dot.setAttribute("cx", String(point.x));
    dot.setAttribute("cy", String(point.y));
  }, [progress, reduced]);

  const waypoint = WAYPOINTS[Math.min(5, Math.floor((reduced ? 0.5 : progress) * 6))];
  return (
    <div className={styles.demoFill} style={{ padding: "1rem" }}>
      <svg viewBox="0 0 400 220" width="100%" height="78%" aria-hidden="true">
        <path
          ref={pathRef}
          d="M24,196 C110,196 120,70 200,64 C280,58 290,140 376,36"
          fill="none"
          stroke="var(--alloy)"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        {["36,196", "118,150", "200,64", "292,96", "340,64", "376,36"].map((pos) => {
          const [x, y] = pos.split(",");
          return <circle key={pos} cx={x} cy={y} r="3" fill="var(--glacier)" />;
        })}
        <circle ref={dotRef} r="6" fill="var(--frost)" stroke="var(--void)" strokeWidth="2" />
      </svg>
      <p className={styles.mono} style={{ color: "var(--glacier)", margin: "0 0 0.5rem" }} role="status">
        {waypoint}
      </p>
      <input
        className={styles.wideControl}
        type="range"
        min={0}
        max={1000}
        value={Math.round((reduced ? 0.5 : progress) * 1000)}
        onChange={(event) => setProgress(Number(event.target.value) / 1000)}
        aria-label="Flythrough progress"
        disabled={reduced}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ FX-03 */
function MomentumDemo({ playing, reduced }: DemoProps) {
  const ringRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ angle: 0, velocity: 0, dragging: false, last: 0, frame: 0 });
  const readoutRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const state = stateRef.current;
    const loop = () => {
      state.frame = requestAnimationFrame(loop);
      if (state.dragging || reduced || !playing) return;
      state.angle += state.velocity;
      state.velocity *= 0.95;
      if (Math.abs(state.velocity) < 0.02) state.velocity = 0;
      const ring = ringRef.current;
      if (ring) ring.style.transform = `rotate(${state.angle.toFixed(2)}deg)`;
      if (readoutRef.current) {
        readoutRef.current.textContent = `${Math.round(((state.angle % 360) + 360) % 360)}° · v ${state.velocity.toFixed(1)}°/frame`;
      }
    };
    loop();
    return () => cancelAnimationFrame(state.frame);
  }, [playing, reduced]);

  const angleFromEvent = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return Math.atan2(event.clientY - (rect.top + rect.height / 2), event.clientX - (rect.left + rect.width / 2));
  };

  const onDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reduced) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const state = stateRef.current;
    state.dragging = true;
    state.velocity = 0;
    state.last = angleFromEvent(event);
  };
  const onMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = stateRef.current;
    if (!state.dragging) return;
    const current = angleFromEvent(event);
    let delta = ((current - state.last) * 180) / Math.PI;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    state.angle += delta;
    state.velocity = state.velocity * 0.6 + delta * 0.4;
    state.last = current;
    const ring = ringRef.current;
    if (ring) ring.style.transform = `rotate(${state.angle.toFixed(2)}deg)`;
  };
  const onUp = () => {
    stateRef.current.dragging = false;
  };

  return (
    <div className={styles.centerText}>
      <div>
        <div
          ref={ringRef}
          className={styles.ring}
          role="slider"
          tabIndex={0}
          aria-label="Momentum ring prototype. Drag to spin, release to keep velocity."
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={24}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onKeyDown={(event) => {
            const state = stateRef.current;
            if (event.key === "ArrowRight") state.velocity += 3;
            if (event.key === "ArrowLeft") state.velocity -= 3;
          }}
          style={
            reduced
              ? { transform: "rotate(24deg)", cursor: "default" }
              : undefined
          }
        />
        <p className={styles.mono} style={{ marginTop: "1rem", color: "var(--alloy)" }}>
          <span ref={readoutRef}>{reduced ? "24° · final state" : "0° · v 0.0°/frame"}</span>
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ FX-04 */
function DisintegrationDemo({ playing, reduced, runKey }: DemoProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = 360;
    const H = 180;
    canvas.width = W;
    canvas.height = H;
    interface Particle { hx: number; hy: number; dx: number; dy: number; dist: number }
    const particles: Particle[] = [];
    for (let x = 42; x < W - 30; x += 9) {
      for (let y = 36; y < H - 26; y += 9) {
        const dx = x - W / 2;
        const dy = y - H / 2;
        const dist = Math.hypot(dx, dy) || 1;
        const jitter = 0.6 + Math.abs(Math.sin(x * 12.9898 + y * 78.233)) * 0.8;
        particles.push({ hx: x, hy: y, dx: (dx / dist) * jitter, dy: (dy / dist) * jitter, dist: dist * jitter });
      }
    }
    const draw = (scatter: number) => {
      ctx.clearRect(0, 0, W, H);
      for (const p of particles) {
        const x = p.hx + p.dx * scatter * 46;
        const y = p.hy + p.dy * scatter * 46;
        ctx.fillStyle = scatter > 0.25 && p.dist < 70 ? "#91beb4" : "#a9b9bc";
        ctx.fillRect(x, y, 2, 2);
      }
    };
    if (reduced || !playing) {
      draw(reduced ? 0 : 0);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = ((now - start) % 2600) / 2600;
      const scatter = t < 0.35 ? t / 0.35 : t < 0.6 ? 1 : Math.max(0, 1 - (t - 0.6) / 0.4);
      draw(scatter);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, reduced, runKey]);

  return (
    <div className={styles.centerText} style={{ padding: "1rem" }}>
      <canvas
        ref={canvasRef}
        style={{ width: "100%", maxWidth: 360, height: "auto" }}
        role="img"
        aria-label="Particle disintegration prototype: a point field disperses and reassembles."
      />
    </div>
  );
}

/* ------------------------------------------------------------------ FX-05 */
function GenieDemo({ playing, reduced, runKey }: DemoProps) {
  const [autoVelocity, setAutoVelocity] = useState(0);
  const [manualVelocity, setManualVelocity] = useState(0);

  useEffect(() => {
    if (!playing || reduced) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setAutoVelocity(Math.sin(((now - start) / 1000) * 2.2) * 82);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, reduced, runKey]);

  const amount = reduced ? 0 : playing ? autoVelocity : manualVelocity;
  return (
    <div className={styles.demoFill} style={{ padding: "1.25rem" }}>
      <div
        className={styles.geniePanel}
        style={{
          transform: reduced
            ? undefined
            : `skewY(${(amount * 0.07).toFixed(2)}deg) scaleY(${(1 - Math.abs(amount) * 0.0012).toFixed(3)})`,
        }}
      >
        <p className={styles.mono} style={{ color: "var(--frost)", margin: 0 }}>
          Content bends with scroll velocity
        </p>
        <p style={{ color: "var(--alloy)", margin: "0.5rem 0 0", fontSize: "0.875rem" }}>
          The panel stretches on fast scroll and settles flat at rest. Text stays DOM — never warped.
        </p>
      </div>
      <p className={styles.mono} style={{ color: "var(--alloy)", marginTop: "1rem" }} role="status">
        velocity {Math.round(amount)} px/s
      </p>
      <input
        className={styles.wideControl}
        type="range"
        min={-100}
        max={100}
        value={Math.round(amount)}
        onChange={(event) => setManualVelocity(Number(event.target.value))}
        aria-label="Genie scroll velocity"
        disabled={reduced || playing}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ FX-06 */
function FlipDemo({ reduced }: DemoProps) {
  const [flipped, setFlipped] = useState(false);
  const layers = ["Pouch shell — 8 mm", "Separator", "Si-C electrode", "Graphite electrode", "Current collector"];
  if (reduced) {
    return (
      <div className={styles.demoFill} style={{ padding: "1.25rem" }}>
        <p className={styles.mono} style={{ color: "var(--glacier)" }}>Exploded layers — final state</p>
        <div className={styles.flipLayers} style={{ marginTop: "0.75rem" }}>
          {layers.map((layer) => (
            <div key={layer} className={styles.flipLayer}>{layer}</div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={styles.flipScene}>
      <div>
        <div className={styles.flipCard} data-flipped={flipped}>
          <div className={styles.flipFace}>
            <span className={styles.mono} style={{ color: "var(--frost)" }}>Battery pouch cell<br />8 mm</span>
          </div>
          <div className={`${styles.flipFace} ${styles.flipBack}`}>
            <div className={styles.flipLayers}>
              {layers.map((layer) => (
                <div key={layer} className={styles.flipLayer}>{layer}</div>
              ))}
            </div>
          </div>
        </div>
        <button
          type="button"
          className={styles.control}
          style={{ marginTop: "1rem", width: "100%" }}
          aria-pressed={flipped}
          onClick={() => setFlipped((value) => !value)}
        >
          {flipped ? "Assemble" : "Explode view"}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ FX-07 */
function TunnelDemo({ playing, reduced }: DemoProps) {
  const running = playing && !reduced;
  return (
    <div className={styles.tunnel} data-running={running} role="img" aria-label="Hyperspace tunnel prototype: machined rings recede toward a destination.">
      {[64, 110, 160, 215, 275, 340].map((size, index) => (
        <span
          key={size}
          className={styles.tunnelRing}
          style={{
            width: size,
            height: size * 0.72,
            animationDelay: `${index * 0.3}s`,
            borderStyle: index % 2 ? "dashed" : "solid",
          }}
        />
      ))}
      <span className={styles.mono} style={{ color: "var(--glacier)", zIndex: 1 }}>Station 01</span>
    </div>
  );
}

/* ------------------------------------------------------------------ FX-08 */
function IrisDemo({ playing, reduced, runKey }: DemoProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (reduced || !playing) return;
    const kick = window.setTimeout(() => setOpen(true), 80);
    const timer = window.setInterval(() => setOpen((value) => !value), 1900);
    return () => {
      window.clearTimeout(kick);
      window.clearInterval(timer);
    };
  }, [playing, reduced, runKey]);

  const shownOpen = reduced ? true : open;
  const clip = shownOpen
    ? "polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)"
    : "circle(16% at 50% 50%)";
  return (
    <div className={styles.demoFill}>
      <div className={styles.irisPanel} style={{ clipPath: clip }}>
        <span className={styles.mono} style={{ color: "var(--frost)" }}>Aperture reveal</span>
      </div>
      <span className={styles.mono} style={{ position: "absolute", left: "1rem", bottom: "0.75rem", color: "var(--alloy)" }}>
        {shownOpen ? "blades open" : "blades closed"}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ FX-09 */
function CarouselDemo({ reduced }: DemoProps) {
  const [angle, setAngle] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ x: number; angle: number } | null>(null);
  const panels = ["01 · Evidence", "02 · Knowledge", "03 · Thermal"] as const;
  const front = ((-Math.round(angle / 120)) % 3 + 3) % 3;

  const snap = (value: number) => setAngle(Math.round(value / 120) * 120);
  return (
    <div style={{ padding: "1rem" }}>
      <div
        className={styles.carouselScene}
        role="group"
        aria-label="Cylinder carousel prototype. Drag or use the buttons to rotate between station panels."
        onPointerDown={(event) => {
          if (reduced) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          dragRef.current = { x: event.clientX, angle };
          setDragging(true);
        }}
        onPointerMove={(event) => {
          if (!dragRef.current || reduced) return;
          setAngle(dragRef.current.angle + (event.clientX - dragRef.current.x) * 0.35);
        }}
        onPointerUp={() => {
          dragRef.current = null;
          setDragging(false);
          if (!reduced) snap(angle);
        }}
      >
        <div
          className={styles.carouselWheel}
          style={{
            transform: `rotateY(${angle}deg)`,
            transition: dragging || reduced ? "none" : undefined,
          }}
        >
          {panels.map((label, index) => (
            <div
              key={label}
              className={styles.carouselPanel}
              style={{ transform: `rotateY(${index * 120}deg) translateZ(92px)` }}
            >
              <span className={styles.mono} style={{ color: "var(--frost)" }}>{label}</span>
            </div>
          ))}
        </div>
      </div>
      <p className={styles.mono} style={{ color: "var(--glacier)", textAlign: "center" }} role="status" aria-live="polite">
        Front: {panels[front]}
      </p>
      <div style={{ display: "flex", gap: "0.5rem", justifyContent: "center", marginTop: "0.5rem" }}>
        <button type="button" className={styles.control} disabled={reduced} onClick={() => snap(angle + 120)}>Previous</button>
        <button type="button" className={styles.control} disabled={reduced} onClick={() => snap(angle - 120)}>Next</button>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- FX-10 */
const SWARM_AGENTS = [
  { label: "Structure", color: "#91beb4", x: 5, y: 8, entry: "translate(-70px,-50px)" },
  { label: "Data", color: "#c9a86a", x: 58, y: 20, entry: "translate(90px,-16px)" },
  { label: "Type", color: "#e6eceb", x: 8, y: 46, entry: "translate(-70px,10px)" },
  { label: "Geometry", color: "#8fb8d8", x: 44, y: 32, entry: "translate(10px,-60px)" },
  { label: "Research", color: "#b48fd8", x: 62, y: 66, entry: "translate(90px,20px)" },
  { label: "Signal", color: "#e08a5a", x: 38, y: 80, entry: "translate(20px,60px)" },
] as const;

function SwarmDemo({ playing, reduced, runKey }: DemoProps) {
  const [active, setActive] = useState(-1);

  useEffect(() => {
    if (reduced || !playing) return;
    const timers: number[] = [];
    const schedule = (offset: number) => {
      SWARM_AGENTS.forEach((_, index) => {
        timers.push(window.setTimeout(() => setActive(index), offset + 350 + index * 750));
      });
      timers.push(
        window.setTimeout(() => setActive(-1), offset + 350 + SWARM_AGENTS.length * 750 + 500),
      );
    };
    schedule(0);
    const loop = window.setInterval(() => schedule(0), 7000);
    return () => {
      window.clearInterval(loop);
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [playing, reduced, runKey]);

  const effectiveActive = reduced
    ? SWARM_AGENTS.length - 1
    : playing
      ? active
      : -1;
  const stageActive = effectiveActive >= 0;
  return (
    <div className={styles.swarmStage} role="img" aria-label="Swarm construction prototype: six coloured cursor agents build the page in sequence.">
      <div
        className={styles.swarmFrame}
        style={{
          inset: "14px 18px",
          opacity: stageActive ? 1 : 0.25,
        }}
      />
      <span
        className={styles.mono}
        style={{
          position: "absolute",
          left: "2rem",
          top: "1.6rem",
          color: "var(--frost)",
          opacity: stageActive ? 1 : 0.3,
          transition: "opacity 400ms var(--field-ease)",
        }}
      >
        FIELD / 00
      </span>
      {SWARM_AGENTS.map((agent, index) => {
        const arrived = effectiveActive >= index;
        const current = effectiveActive === index;
        return (
          <span
            key={agent.label}
            className={styles.swarmCursor}
            style={{
              color: agent.color,
              left: `${agent.x}%`,
              top: `${agent.y}%`,
              opacity: arrived ? 1 : 0,
              transform: arrived ? "translate(0,0)" : agent.entry,
              transitionDelay: current ? "0ms" : undefined,
            }}
          >
            <svg className={styles.swarmCursorArrow} viewBox="0 0 24 28" aria-hidden="true">
              <path d="M4 2 L21 13 L12 15 L15 24 L11 26 L8 17 L4 22 Z" />
            </svg>
            {agent.label}
          </span>
        );
      })}
      <span className={styles.mono} style={{ position: "absolute", right: "1rem", bottom: "0.75rem", color: "var(--alloy)" }}>
        {reduced ? "final state — no replay" : effectiveActive >= 0 ? `${SWARM_AGENTS[effectiveActive].label} constructing` : "press replay"}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ cards */
const CARDS: Array<{
  id: string;
  title: string;
  text: string;
  budget: string;
  integrated: string;
  Demo: DemoComponent;
}> = [
  {
    id: "FX-01",
    title: "Liquid cursor reveal",
    text: "Pointer velocity drives a soft lens that reveals a hidden layer: on the hero it exposes the aperture tick layer; on research instruments it raises local annotation contrast. No glow, no new hue.",
    budget: "GPU shader lens · ≤92px radius",
    integrated: "LivingField + LiquidAnnotations",
    Demo: LiquidDemo,
  },
  {
    id: "FX-02",
    title: "3D page flythrough",
    text: "Native scroll drives a six-waypoint camera through the apparatus: approach, between structures, stations, pullback, signal. Reversible, damped, no scroll interception.",
    budget: "WP0–WP5 · fov 30–40",
    integrated: "CameraRig homepage flythrough",
    Demo: FlythroughDemo,
  },
  {
    id: "FX-03",
    title: "Object momentum",
    text: "Grab the aperture assembly, flick it, and it keeps spinning with damped inertia before settling. Keyboard arrows apply the same impulse.",
    budget: "0.95× damping / frame",
    integrated: "Momentum (hero) + inspector REST/ROTATE",
    Demo: MomentumDemo,
  },
  {
    id: "FX-04",
    title: "Particle disintegration",
    text: "Geometry breaks into points along its own normals, disperses, then reassembles to the identical rest frame. Used sparingly: hero reveal and station transitions.",
    budget: "≤1,800 samples",
    integrated: "DisintegrationBurst",
    Demo: DisintegrationDemo,
  },
  {
    id: "FX-05",
    title: "Genie scroll",
    text: "A bounded vertical domain warp at phase boundaries only: content compresses and flows while scrolling fast, then settles. DOM text is never warped.",
    budget: "280ms envelope · boundaries only",
    integrated: "LivingField warp (documented V05 limitation)",
    Demo: GenieDemo,
  },
  {
    id: "FX-06",
    title: "3D specimen flip",
    text: "The battery specimen flips 180° into an exploded layer view using only documented layers (8 mm pouch, separator, electrodes). Labels stay DOM throughout.",
    budget: "450ms flip · 5 layers",
    integrated: "ThermalEnvironment + SpecimenFlip",
    Demo: FlipDemo,
  },
  {
    id: "FX-07",
    title: "Hyperspace tunnel",
    text: "Twelve partial machined bands recede as the camera travels between stations — only on multi-facet jumps, paired 900ms end, zero motion at rest.",
    budget: "12 bands · >1 facet only",
    integrated: "TunnelTransition",
    Demo: TunnelDemo,
  },
  {
    id: "FX-08",
    title: "Clip-path iris reveal",
    text: "Six-blade aperture masks reveal headings and panels in sync with the camera. Final geometry and text are byte-identical to the reduced state.",
    budget: "≤900ms settle",
    integrated: "IrisReveal + KineticText",
    Demo: IrisDemo,
  },
  {
    id: "FX-09",
    title: "Cylinder carousel",
    text: "The three stations ride a cylinder: drag, wheel or arrow keys rotate it, release snaps the front panel square in under 900ms. aria-current mirrors the front facet.",
    budget: "3 facets · 120° snap",
    integrated: "StationCarousel + ResearchIndex",
    Demo: CarouselDemo,
  },
  {
    id: "FX-10",
    title: "Swarm construction",
    text: "Six coloured cursor agents enter from different edges and build the page in sequence — frames, scale, type, arcs, station leaders, signal — then hand off to the real DOM. Skippable, first visit only.",
    budget: "≤5.6s · skip <400ms",
    integrated: "SwarmConstruction (hero)",
    Demo: SwarmDemo,
  },
];

function EffectCard({ card }: { card: (typeof CARDS)[number] }) {
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const [fps, setFps] = useState<number | null>(null);

  useEffect(() => {
    if (!playing || reduced) return;
    let frame = 0;
    let frames = 0;
    let lastSample = performance.now();
    const tick = (now: number) => {
      frames += 1;
      frame = requestAnimationFrame(tick);
      if (now - lastSample >= 500) {
        setFps(Math.round((frames * 1000) / (now - lastSample)));
        frames = 0;
        lastSample = now;
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, reduced, runKey]);

  const Demo = card.Demo;
  const shownFps = playing && !reduced ? fps : null;
  const status = reduced ? "Reduced preview — final state" : playing ? "Playing" : "At rest";
  return (
    <article className={styles.card} aria-labelledby={`${card.id}-title`}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle} id={`${card.id}-title`}>
          {card.title}
        </h2>
        <span className={styles.cardId}>{card.id}</span>
      </div>
      <div className={styles.preview}>
        <Demo playing={playing} reduced={reduced} runKey={runKey} />
      </div>
      <div className={styles.cardBody}>
        <p className={styles.cardText}>{card.text}</p>
        <p className={styles.cardMeta}>
          <span>Budget: {card.budget}</span>
          <span>Integrated: {card.integrated}</span>
          <span role="status">
            {status}
            {shownFps !== null ? ` · ${shownFps} fps` : ""}
          </span>
        </p>
      </div>
      <div className={styles.controls}>
        <button
          type="button"
          className={styles.control}
          onClick={() => {
            setRunKey((value) => value + 1);
            setPlaying(true);
            setReduced(false);
          }}
        >
          Replay
        </button>
        <button
          type="button"
          className={styles.control}
          onClick={() => {
            setRunKey((value) => value + 1);
            setPlaying(false);
            setReduced(false);
          }}
        >
          Reset
        </button>
        <button
          type="button"
          className={styles.control}
          aria-pressed={reduced}
          onClick={() => setReduced((value) => !value)}
        >
          Reduced preview
        </button>
      </div>
    </article>
  );
}

export function MotionLab() {
  return (
    <div className={styles.lab}>
      <header className={styles.masthead}>
        <p className={styles.eyebrow}>Motion lab / FX-01 — FX-10</p>
        <h1 className={styles.title}>Motion Lab</h1>
        <p className={styles.intro}>
          Ten isolated prototypes for approval, built before integration per the V3
          brief. Every card can be replayed and reset, previewed in its reduced-motion
          final state, and shows a live frame-rate readout while playing. The same
          effects run integrated inside the real routes — this lab never replaces
          them. Set the site-wide motion control to REDUCED or OFF in the lower rail
          for the static experience.
        </p>
      </header>
      <div className={styles.grid}>
        {CARDS.map((card) => (
          <EffectCard key={card.id} card={card} />
        ))}
      </div>
      <PostQuantumPanel />
    </div>
  );
}
