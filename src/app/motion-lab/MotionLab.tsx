"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useField } from "@/components/field-provider";
import { hasWebGL } from "@/lib/webgl-detect";
import { labRegistry } from "@/components/motion/lab/registry";
import type { LabPrototype, V3EffectId } from "@/types";
import styles from "./motion-lab.module.css";

/** Interface-owned catalogue. The 3D agent owns the prototype registry; this
 *  list is the stable ten-effect index shown even before that module lands. */
const CATALOGUE: readonly (LabPrototype & { fx: string })[] = [
  {
    fx: "FX-01",
    id: "liquid",
    name: "Liquid Cursor Reveal",
    purpose: "A bounded lens raises local contour/tick alpha under attention.",
    perf: "1 shader pass · ~2 draw calls · full-tier",
  },
  {
    fx: "FX-02",
    id: "flythrough",
    name: "3D Page Flythrough",
    purpose: "One reversible native-scroll track through six camera waypoints.",
    perf: "0 extra passes · ~1 draw call · full-tier",
  },
  {
    fx: "FX-03",
    id: "momentum",
    name: "Object Click Momentum",
    purpose: "Drag impulse decays and returns to the committed rest orientation.",
    perf: "0 extra passes · ~3 draw calls · full-tier",
  },
  {
    fx: "FX-04",
    id: "disintegration",
    name: "Particle Disintegration",
    purpose: "The existing ≤24 sample points travel to the probe and back.",
    perf: "1 pass · ≤24 points · full-tier",
  },
  {
    fx: "FX-05",
    id: "genie",
    name: "Genie Scroll Distortion",
    purpose: "A bounded vertical domain warp at three phase boundaries.",
    perf: "1 full-frame warp pass · ~2 draw calls · full-tier",
  },
  {
    fx: "FX-06",
    id: "flip",
    name: "Battery Specimen Flip",
    purpose: "An 8 mm cross-section exposes only documented material strata.",
    perf: "0 extra passes · ~8 draw calls · full-tier",
  },
  {
    fx: "FX-07",
    id: "tunnel",
    name: "Hyperspace Tunnel",
    purpose: "Twelve partial rings recede on a long-distance station jump.",
    perf: "1 iris pass · ~13 draw calls · full-tier",
  },
  {
    fx: "FX-08",
    id: "clip",
    name: "Clip-path / Iris Reveal",
    purpose: "Six Aperture-blade masks settle DOM text with the camera.",
    perf: "0 GPU passes · CSS clip-path · compact-tier",
  },
  {
    fx: "FX-09",
    id: "carousel",
    name: "Cylinder Carousel",
    purpose: "Three station apparatuses snap to one front-facing facet.",
    perf: "0 extra passes · ~6 draw calls · full-tier",
  },
  {
    fx: "FX-10",
    id: "swarm",
    name: "Swarm Construction",
    purpose: "Six proxy agents measure the arrival into being, once per visit.",
    perf: "0 GPU passes · ≤24 SVG paths · compact-tier",
  },
] as const;

export function MotionLab() {
  const { state } = useField();
  const [activeId, setActiveId] = useState<V3EffectId>("liquid");
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [scrub, setScrub] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [webgl, setWebgl] = useState<boolean | null>(null);

  useEffect(() => {
    // Previews are canvases; never mount one into an environment that cannot
    // create a WebGL context. The catalogue and controls still load.
    queueMicrotask(() => setWebgl(hasWebGL()));
  }, []);

  const selected = useMemo(
    () => CATALOGUE.find((entry) => entry.id === activeId) ?? CATALOGUE[0],
    [activeId],
  );
  // The registry is the single source of prototype implementations. No local
  // effect engine is substituted when an entry is missing.
  const registered = labRegistry[activeId] ?? null;
  const Preview = registered?.Component;
  const catalogued: LabPrototype = registered ?? selected;

  const emit = useCallback(
    (id: V3EffectId, action: "start" | "end" | "replay", value?: number) => {
      window.dispatchEvent(
        new CustomEvent("field:v3-effect", {
          detail: {
            id,
            action,
            ...(value === undefined ? {} : { value }),
          },
        }),
      );
    },
    [],
  );

  const select = (id: V3EffectId) => {
    if (id === activeId) return;
    // One staged effect: the previous key unmounts before the next mounts.
    emit(activeId, "end");
    setActiveId(id);
    setPlaying(true);
    setReduced(false);
    setSpeed(1);
    setScrub(0);
    setCycle((n) => n + 1);
  };

  const replay = () => {
    setPlaying(true);
    setScrub(0);
    setCycle((n) => n + 1);
    emit(activeId, "replay", speed);
  };

  const reset = () => {
    setPlaying(true);
    setReduced(false);
    setSpeed(1);
    setScrub(0);
    setCycle((n) => n + 1);
    emit(activeId, "end");
  };

  const staticMode = reduced || state.motion === "reduced" || state.motionOff;

  return (
    <div className={styles.lab}>
      <header className={styles.head}>
        <p className="field-mono">TOOL / EFFECT INSPECTOR</p>
        <h1 className={styles.title}>Motion Lab</h1>
        <p className={styles.lede}>
          Ten effects in isolation. One prototype is active at a time; selecting
          another disposes the previous preview before mounting its replacement.
        </p>
      </header>

      <div className={styles.body}>
        <nav className={styles.catalogue} aria-label="Effect prototypes">
          <ol>
            {CATALOGUE.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  className={styles.choice}
                  aria-pressed={activeId === entry.id}
                  onClick={() => select(entry.id)}
                >
                  <span className={`field-mono ${styles.choiceFx}`}>{entry.fx}</span>
                  <span className={styles.choiceName}>{entry.name}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <section className={styles.inspector} aria-labelledby="lab-selected-title">
          <div className={styles.inspectorHead}>
            <p className="field-mono">
              {selected.fx} / {selected.id.toUpperCase()}
            </p>
            <h2 id="lab-selected-title" className={styles.selectedTitle}>
              {catalogued.name}
            </h2>
            <p className={styles.purpose}>{catalogued.purpose}</p>
            <p className={`field-mono ${styles.perf}`}>
              PERF EST. {catalogued.perf}
            </p>
          </div>

          <div
            className={styles.stage}
            data-active={playing}
            data-reduced={staticMode}
            data-registry={registered ? "ready" : "absent"}
          >
            {Preview && webgl ? (
              <Preview
                key={`${activeId}-${cycle}-${staticMode ? "reduced" : "full"}`}
                active={playing && !staticMode}
                reduced={staticMode}
              />
            ) : (
              <p className={styles.stageNote} role="status">
                {webgl === null
                  ? "Checking preview capability …"
                  : webgl === false
                    ? "WebGL unavailable — preview canvas not mounted. The registry and all ten prototypes remain listed; only the static end state is described."
                    : "Prototype registry entry unavailable — preview pending. The catalogue above is the stable effect index."}
              </p>
            )}
          </div>

          <div className={styles.controls}>
            <button
              type="button"
              className={styles.control}
              onClick={() => {
                setPlaying((value) => !value);
                emit(activeId, playing ? "end" : "start");
              }}
              aria-pressed={playing}
            >
              {playing ? "PAUSE" : "PLAY"}
            </button>
            <button type="button" className={styles.control} onClick={replay}>
              REPLAY
            </button>
            <button type="button" className={styles.control} onClick={reset}>
              RESET
            </button>
            <button
              type="button"
              className={styles.control}
              onClick={() => setReduced((value) => !value)}
              aria-pressed={reduced}
            >
              REDUCED PREVIEW
            </button>

            <label className={styles.slider}>
              <span className="field-mono">SPEED {speed.toFixed(2)}×</span>
              <input
                type="range"
                min={0.5}
                max={2}
                step={0.25}
                value={speed}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  setSpeed(value);
                  emit(activeId, "replay", value);
                }}
              />
            </label>
            <label className={styles.slider}>
              <span className="field-mono">PHASE / SCRUB {scrub.toFixed(2)}</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={scrub}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  setScrub(value);
                  emit(activeId, "replay", value);
                }}
              />
            </label>
          </div>

          <p className={styles.footNote}>
            {staticMode
              ? "Reduced preview: synchronous end state, no timeline running."
              : "Live preview reads local fixtures only; production DOM facts and the home effect bus are untouched."}
          </p>
        </section>
      </div>
    </div>
  );
}
