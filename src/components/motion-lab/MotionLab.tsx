"use client";

/**
 * MOTION LAB (brief §6) — ten independently testable FX prototypes.
 * Every card has Replay / Reset and a Normal | Reduced | Off mode:
 * Normal runs the preview, Reduced shows the production final state with
 * loops stopped, Off shows the static final state with no loops at all.
 * The site-wide OFF preference (INDEX overlay) overrides every card.
 * DOM-native cards reuse production components (FX-01 LiquidAnnotations,
 * FX-06 documented layers, FX-08 ui/IrisReveal); WebGL-native cards are
 * labelled schematics of their production engines, which run integrated
 * in the real routes (`/field`, `/research`, inspector).
 */
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useField } from "@/components/field-provider";
import { LiquidAnnotations } from "@/components/research/LiquidAnnotations";
import { IrisReveal } from "@/components/ui";
import { thermalGeometryAnnotations } from "@/data/thermal";
import { PostQuantumPanel } from "./PostQuantumPanel";
import styles from "./motion-lab.module.css";

interface DemoProps {
  playing: boolean;
  reduced: boolean;
  off: boolean;
  runKey: number;
}

type LabMode = "normal" | "reduced" | "off";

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
/** Production FX-01 DOM half: `LiquidAnnotations` over documented thermal
 *  annotations (the same items `ThermalEnvironment` renders). Reduced/Off
 *  render the same list statically — the production lens is simply absent. */
const LIQUID_ITEMS = [
  { id: "slab", label: "Cell domain", value: thermalGeometryAnnotations.slab },
  {
    id: "grid",
    label: "Nodal grid",
    value: `${thermalGeometryAnnotations.nodes} \u00b7 ${thermalGeometryAnnotations.spacing}`,
  },
  { id: "scheme", label: "Numerical scheme", value: thermalGeometryAnnotations.fourier },
  {
    id: "natural",
    label: "Natural convection",
    value: thermalGeometryAnnotations.convectionNatural,
  },
  {
    id: "forced",
    label: "Forced airflow / vapour chamber",
    value: thermalGeometryAnnotations.convectionForced,
  },
] as const;

function LiquidDemo({ playing, reduced, off }: DemoProps) {
  if (reduced || off || !playing) {
    return (
      <div className={styles.demoFill} style={{ padding: "1rem", overflow: "auto" }}>
        <p className={styles.mono} style={{ color: "var(--glacier)", marginBottom: "0.75rem" }}>
          Documented annotations — static final state
        </p>
        <ul className={styles.liquidStaticList}>
          {LIQUID_ITEMS.map((item) => (
            <li key={item.id}>
              <span>{item.label}</span>
              <span>{item.value}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className={styles.demoFill} style={{ padding: "1rem", overflow: "auto" }}>
      <p className={styles.mono} style={{ color: "var(--glacier)", marginBottom: "0.35rem" }}>
        Move the pointer, focus a line, or press-and-hold on touch
      </p>
      <LiquidAnnotations label="FX-01 liquid annotations (documented)" items={LIQUID_ITEMS} />
    </div>
  );
}

/* ------------------------------------------------------------------ FX-02 */
function FlythroughDemo({ playing, reduced, off, runKey }: DemoProps) {
  const pathRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!playing || reduced || off) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = ((now - start) % 8000) / 8000;
      setProgress(t < 0.5 ? t * 2 : 2 - t * 2);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, reduced, off, runKey]);

  useEffect(() => {
    const path = pathRef.current;
    const dot = dotRef.current;
    if (!path || !dot || typeof path.getTotalLength !== "function") return;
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
      {/* No live region here: this text updates per animation frame and
          would chatter; the labelled range below carries the value. */}
      <p className={styles.mono} style={{ color: "var(--glacier)", margin: "0 0 0.5rem" }} aria-hidden="true">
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
        disabled={reduced || off}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ FX-03 */
function MomentumDemo({ playing, reduced, off, runKey }: DemoProps) {
  const ringRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ angle: 0, velocity: 0, dragging: false, last: 0, frame: 0 });
  const readoutRef = useRef<HTMLSpanElement>(null);
  const live = playing && !reduced && !off;

  // Replay/Reset return the ring to rest (0°, matching production rest).
  useEffect(() => {
    const state = stateRef.current;
    state.angle = 0;
    state.velocity = 0;
    state.dragging = false;
    if (ringRef.current) ringRef.current.style.transform = "rotate(0deg)";
    if (readoutRef.current) {
      readoutRef.current.textContent = reduced || off ? "0° · final state" : "0° · v 0.0°/frame";
    }
  }, [runKey, reduced, off, playing]);

  useEffect(() => {
    if (!live) return;
    const state = stateRef.current;
    const loop = () => {
      state.frame = requestAnimationFrame(loop);
      if (state.dragging) return;
      state.angle += state.velocity;
      state.velocity *= 0.95;
      if (Math.abs(state.velocity) < 0.02) state.velocity = 0;
      const ring = ringRef.current;
      const display = Math.round(((state.angle % 360) + 360) % 360);
      if (ring) {
        ring.style.transform = `rotate(${state.angle.toFixed(2)}deg)`;
        ring.setAttribute("aria-valuenow", String(display));
      }
      if (readoutRef.current) {
        readoutRef.current.textContent = `${display}° · v ${state.velocity.toFixed(1)}°/frame`;
      }
    };
    loop();
    return () => cancelAnimationFrame(state.frame);
  }, [live]);

  const angleFromEvent = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return Math.atan2(event.clientY - (rect.top + rect.height / 2), event.clientX - (rect.left + rect.width / 2));
  };

  const onDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reduced || off) return;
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
    if (ring) {
      ring.style.transform = `rotate(${state.angle.toFixed(2)}deg)`;
      ring.setAttribute(
        "aria-valuenow",
        String(Math.round(((state.angle % 360) + 360) % 360)),
      );
    }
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
          aria-valuenow={0}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onKeyDown={(event) => {
            if (reduced || off) return;
            const state = stateRef.current;
            if (event.key === "ArrowRight") {
              event.preventDefault();
              state.velocity = Math.min(12, state.velocity + 3);
            }
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              state.velocity = Math.max(-12, state.velocity - 3);
            }
          }}
          style={
            reduced || off
              ? { transform: "rotate(0deg)", cursor: "default" }
              : undefined
          }
        />
        <p className={styles.mono} style={{ marginTop: "1rem", color: "var(--alloy)" }}>
          <span ref={readoutRef}>{reduced || off ? "0° · final state" : "0° · v 0.0°/frame"}</span>
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ FX-04 */
function DisintegrationDemo({ playing, reduced, off, runKey }: DemoProps) {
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
    if (reduced || off || !playing) {
      draw(0);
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
  }, [playing, reduced, off, runKey]);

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
function GenieDemo({ playing, reduced, off, runKey }: DemoProps) {
  const [autoVelocity, setAutoVelocity] = useState(0);
  const [manualVelocity, setManualVelocity] = useState(0);
  const live = playing && !reduced && !off;

  useEffect(() => {
    if (!live) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setAutoVelocity(Math.sin(((now - start) / 1000) * 2.2) * 82);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [live, runKey]);

  const amount = reduced || off ? 0 : playing ? autoVelocity : manualVelocity;
  return (
    <div className={styles.demoFill} style={{ padding: "1.25rem" }}>
      <div style={{ position: "relative" }}>
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            border: "1px solid var(--field-line-strong)",
            background: "var(--graphite)",
            transform:
              reduced || off
                ? undefined
                : `skewY(${(amount * 0.07).toFixed(2)}deg) scaleY(${(1 - Math.abs(amount) * 0.0012).toFixed(3)})`,
          }}
        />
        <div style={{ position: "relative", padding: "1.25rem 1.5rem" }}>
          <p className={styles.mono} style={{ color: "var(--frost)", margin: 0 }}>
            Panel boundary bends with scroll velocity
          </p>
          <p style={{ color: "var(--alloy)", margin: "0.5rem 0 0", fontSize: "0.875rem" }}>
            Schematic of the production canvas warp: only the field domain
            deforms, briefly at phase boundaries. This text is never warped.
          </p>
        </div>
      </div>
      <p className={styles.mono} style={{ color: "var(--alloy)", marginTop: "1rem" }}>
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
        disabled={reduced || off || playing}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ FX-06 */
/** Documented cross-section layers — identical to the inspector layer brief. */
const FLIP_LAYERS = [
  "Separator",
  "Electrode layers (Si-C / graphite)",
  thermalGeometryAnnotations.slab,
  `${thermalGeometryAnnotations.nodes} \u00b7 ${thermalGeometryAnnotations.spacing}`,
  thermalGeometryAnnotations.fourier,
  thermalGeometryAnnotations.threshold,
] as const;

function FlipDemo({ reduced, off }: DemoProps) {
  const [flipped, setFlipped] = useState(false);

  if (reduced || off) {
    return (
      <div className={styles.demoFill} style={{ padding: "1.25rem", overflow: "auto" }}>
        <p className={styles.mono} style={{ color: "var(--glacier)" }}>Exploded layers — final state</p>
        <div className={styles.flipLayers} style={{ marginTop: "0.75rem" }}>
          {FLIP_LAYERS.map((layer) => (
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
              {FLIP_LAYERS.map((layer) => (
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
function TunnelDemo({ playing, reduced, off }: DemoProps) {
  const running = playing && !reduced && !off;
  return (
    <div className={styles.tunnel} data-running={running} role="img" aria-label="Hyperspace tunnel prototype: machined rings recede toward a destination during station travel, and are absent at rest.">
      {running
        ? [64, 110, 160, 215, 275, 340].map((size, index) => (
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
          ))
        : null}
      <span className={styles.mono} style={{ color: "var(--glacier)", zIndex: 1 }}>
        {running ? "Station 01" : "Station 01 — at rest"}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ FX-08 */
function IrisDemo({ playing, reduced, off }: DemoProps) {
  if (reduced || off || !playing) {
    return (
      <div className={styles.demoFill}>
        <div
          className={styles.irisPanel}
          style={{
            clipPath:
              "polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)",
          }}
        >
          <span className={styles.mono} style={{ color: "var(--frost)" }}>Aperture reveal — final state</span>
        </div>
      </div>
    );
  }
  return (
    <div className={styles.demoFill}>
      <IrisReveal as="div" blade={0} className={styles.irisPanelStatic}>
        <span className={styles.mono} style={{ color: "var(--frost)" }}>Aperture reveal</span>
      </IrisReveal>
      <span className={styles.mono} style={{ position: "absolute", left: "1rem", bottom: "0.75rem", color: "var(--alloy)" }}>
        production six-blade iris (ui/IrisReveal)
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ FX-09 */
function CarouselDemo({ reduced, off }: DemoProps) {
  const [angle, setAngle] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ x: number; angle: number } | null>(null);
  const panels = ["01 \u00b7 Evidence", "02 \u00b7 Knowledge", "03 \u00b7 Thermal"] as const;
  const front = ((-Math.round(angle / 120)) % 3 + 3) % 3;
  const live = !reduced && !off;

  const snap = (value: number) => setAngle(Math.round(value / 120) * 120);

  return (
    <div style={{ padding: "1rem" }}>
      <div
        className={styles.carouselScene}
        role="group"
        aria-label="Cylinder carousel prototype. Drag or use the buttons to rotate between station panels."
        onPointerDown={(event) => {
          if (!live) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          dragRef.current = { x: event.clientX, angle };
          setDragging(true);
        }}
        onPointerMove={(event) => {
          if (!dragRef.current || !live) return;
          setAngle(dragRef.current.angle + (event.clientX - dragRef.current.x) * 0.35);
        }}
        onPointerUp={() => {
          dragRef.current = null;
          setDragging(false);
          if (live) snap(angle);
        }}
      >
        <div
          className={styles.carouselWheel}
          style={{
            transform: `rotateY(${angle}deg)`,
            transition: dragging || reduced || off ? "none" : undefined,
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
        {/* front = -angle/120 (mod 3): Next advances the front index. */}
        <button type="button" className={styles.control} disabled={!live} onClick={() => snap(angle + 120)}>Previous</button>
        <button type="button" className={styles.control} disabled={!live} onClick={() => snap(angle - 120)}>Next</button>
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

function SwarmDemo({ playing, reduced, off, runKey }: DemoProps) {
  const [active, setActive] = useState(-1);

  useEffect(() => {
    if (reduced || off || !playing) return;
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
  }, [playing, reduced, off, runKey]);

  // Production REDUCED/OFF mounts no swarm at all — the built page is simply
  // there. The lab mirror keeps the stage frame and removes every cursor.
  const effectiveActive = reduced || off ? -1 : playing ? active : -1;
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
        {reduced || off ? "final state — no swarm (reduced/off)" : effectiveActive >= 0 ? `${SWARM_AGENTS[effectiveActive].label} constructing` : "press replay"}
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
    text: "Pointer velocity drives a soft lens that reveals a hidden layer: on the hero it exposes the aperture tick layer; on research instruments it raises local annotation contrast. This card renders the production LiquidAnnotations DOM half. No glow, no new hue.",
    budget: "Effect-bus lens · focus + touch-hold parity",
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
    text: "Geometry breaks into points along its own normals, disperses, then reassembles to the identical rest frame. Used sparingly: hero reveal and station transitions. The lab preview is a schematic 2D canvas; production samples the real volume.",
    budget: "Production tier budget 24/12/0 samples · lab canvas is schematic",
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
    text: "The battery specimen flips 180\u00b0 into an exploded layer view using only the documented cross-section layers. Labels stay DOM throughout. Lab preview is a schematic DOM card.",
    budget: "Production 900ms flip + 500ms separation · 6 documented layers",
    integrated: "ThermalEnvironment + SpecimenFlip",
    Demo: FlipDemo,
  },
  {
    id: "FX-07",
    title: "Hyperspace tunnel",
    text: "Twelve partial machined bands recede as the camera travels between stations — only on multi-facet jumps, paired 900ms end, zero motion at rest. Lab rings are schematic ellipses.",
    budget: "12 bands · >1 facet only",
    integrated: "TunnelTransition",
    Demo: TunnelDemo,
  },
  {
    id: "FX-08",
    title: "Clip-path iris reveal",
    text: "Six-blade aperture masks reveal headings and panels in sync with the camera. This card uses the production ui/IrisReveal. Final geometry and text are byte-identical to the reduced state.",
    budget: "420ms settle · production ui/IrisReveal on this card",
    integrated: "IrisReveal + KineticText",
    Demo: IrisDemo,
  },
  {
    id: "FX-09",
    title: "Cylinder carousel",
    text: "The three stations ride a cylinder: drag, wheel or arrow keys rotate it, release snaps the front panel square in under 900ms. aria-current mirrors the front facet. Lab drag is interactive; production mirrors selection into the canvas beat.",
    budget: "3 facets · 120° snap",
    integrated: "StationCarousel + ResearchIndex/Traverse mirror",
    Demo: CarouselDemo,
  },
  {
    id: "FX-10",
    title: "Swarm construction",
    text: "Six coloured cursor agents enter from different edges and build the page in sequence — frames, scale, type, arcs, station leaders, signal — then hand off to the real DOM. Skippable, first visit only. This lab preview loops for inspection; production runs once.",
    budget: "≤5.6s · skip <400ms",
    integrated: "SwarmConstruction (hero)",
    Demo: SwarmDemo,
  },
];

function EffectCard({ card }: { card: (typeof CARDS)[number] }) {
  const { state } = useField();
  const globalOff = state.motionOff;
  const [mode, setMode] = useState<LabMode>("normal");
  const [paused, setPaused] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const [fps, setFps] = useState<number | null>(null);
  const [inView, setInView] = useState(true);
  const previewRef = useRef<HTMLDivElement>(null);

  // Site-wide OFF overrides every card: static final state, no loops.
  const effectiveMode: LabMode = globalOff ? "off" : mode;
  const reduced = effectiveMode === "reduced";
  const off = effectiveMode === "off";
  const playing = effectiveMode === "normal" && !paused && inView;

  // Pause offscreen previews so ten loops never stack while scrolling.
  useEffect(() => {
    const node = previewRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) setInView(entry.isIntersecting);
      },
      { threshold: 0.08 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || reduced || off) return;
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
  }, [playing, reduced, off, runKey]);

  const Demo = card.Demo;
  const shownFps = playing && !reduced && !off ? fps : null;
  const status = globalOff
    ? "Site motion OFF — static final state"
    : off
      ? "Off — static final state, loops stopped"
      : reduced
        ? "Reduced preview — final state"
        : playing
          ? "Playing"
          : paused
            ? "At rest (reset)"
            : "Paused offscreen";

  const chooseMode = (next: LabMode) => {
    setMode(next);
    setPaused(false);
    setRunKey((value) => value + 1);
  };

  return (
    <article className={styles.card} aria-labelledby={`${card.id}-title`}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle} id={`${card.id}-title`}>
          {card.title}
        </h2>
        <span className={styles.cardId}>{card.id}</span>
      </div>
      <div className={styles.preview} ref={previewRef}>
        <Demo key={runKey} playing={playing} reduced={reduced} off={off} runKey={runKey} />
      </div>
      <div className={styles.cardBody}>
        <p className={styles.cardText}>{card.text}</p>
        <p className={styles.cardMeta}>
          <span>Budget: {card.budget}</span>
          <span>Integrated: {card.integrated}</span>
          <span role="status">
            {status}
            {shownFps !== null ? ` \u00b7 ${shownFps} fps (display)` : ""}
          </span>
        </p>
      </div>
      <div className={styles.controls} role="group" aria-label={`${card.id} transport controls`}>
        <button
          type="button"
          className={styles.control}
          disabled={globalOff}
          onClick={() => {
            setRunKey((value) => value + 1);
            setMode("normal");
            setPaused(false);
          }}
        >
          Replay
        </button>
        <button
          type="button"
          className={styles.control}
          disabled={globalOff}
          onClick={() => {
            setPaused(true);
            setRunKey((value) => value + 1);
          }}
        >
          Reset
        </button>
        {(["normal", "reduced", "off"] as const).map((option) => (
          <button
            key={option}
            type="button"
            className={styles.control}
            aria-pressed={effectiveMode === option}
            disabled={globalOff}
            onClick={() => chooseMode(option)}
          >
            {option === "normal" ? "Normal" : option === "reduced" ? "Reduced" : "Off"}
          </button>
        ))}
      </div>
      {globalOff ? (
        <p className={styles.cardMeta} style={{ padding: "0 1rem 1rem" }}>
          Site motion is OFF (INDEX overlay) — previews are held static until
          you change that setting.
        </p>
      ) : null}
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
          Ten independently testable prototypes. Every card can be replayed and
          reset and switched between Normal, Reduced and Off previews; the
          frame-rate readout is the display rate while a preview runs, and
          offscreen previews pause. DOM-native cards reuse production
          components; WebGL-native cards are labelled schematics — the same
          effects run integrated inside the real routes. The site-wide motion
          control lives in the INDEX overlay (press /): REDUCED or OFF there
          holds every lab preview in its static final state.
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
