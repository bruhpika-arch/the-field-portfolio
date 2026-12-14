"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  FieldState,
  MotionPreference,
  MotionSetting,
  ProjectSlug,
  Section,
  StationId,
} from "@/types";
import { useMediaMode, useReducedMotion } from "@/hooks/useEnvironment";
import { createMotionBus, type MotionBus } from "@/lib/motion-bus";
import { createEffectBus, type EffectBus } from "@/lib/effect-bus";

const PREF_KEY = "field:motion-preference";
// V3 stored "auto" as the default for everyone, so a bare stored "auto" is
// still migrated to NORMAL. This marker records an AUTO choice made from the
// current four-way control, which must survive a reload.
const AUTO_EXPLICIT_KEY = "field:motion-auto-explicit";

interface FieldContextValue {
  state: FieldState;
  motionBus: MotionBus;
  effectBus: EffectBus;
  setSection: (section: Section) => void;
  setActiveStation: (station: ProjectSlug | null) => void;
  setHovered: (station: StationId | null) => void;
  setSelected: (station: StationId | null) => void;
  setInspectorOpen: (open: boolean) => void;
  setMotion: (motion: MotionSetting) => void;
  setMotionPreference: (preference: MotionPreference) => void;
  setCalibrationDone: (done: boolean) => void;
  setScrollProgress: (progress: number) => void;
  skipArrival: () => void;
  /** False until the stored motion preference has been read (first paint). */
  preferenceHydrated: boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);

type InternalState = Omit<
  FieldState,
  "media" | "motion" | "motionPreference" | "motionOff" | "sceneMode"
>;

const initialState: InternalState = {
  section: "field",
  activeStation: null,
  hovered: null,
  selected: null,
  inspectorOpen: false,
  calibrationDone: false,
  scrollProgress: 0,
};

export function FieldProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<InternalState>(initialState);
  const [motionBus] = useState(createMotionBus);
  const [effectBus] = useState(createEffectBus);
  // Default AUTO (audit X-1): with nothing stored, the OS reduced-motion
  // preference is respected from the first hydrated render. An explicit
  // stored choice always wins over this default.
  const [motionPreference, setMotionPreference] =
    useState<MotionPreference>("auto");
  const [preferenceHydrated, setPreferenceHydrated] = useState(false);
  const preferenceTouched = useRef(false);
  const media = useMediaMode();
  const prefersReduced = useReducedMotion();

  // AUTO follows the OS; NORMAL/REDUCED/OFF are explicit overrides. With no
  // stored preference the initial AUTO keeps OS reduced-motion respected.
  const motionOff = motionPreference === "off";
  const motion: MotionSetting =
    motionOff ||
    motionPreference === "reduced" ||
    (motionPreference === "auto" && prefersReduced)
      ? "reduced"
      : "full";

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        // An explicit choice made before hydration wins over storage.
        if (!preferenceTouched.current) {
          const stored = window.localStorage.getItem(PREF_KEY);
          if (
            stored === "auto" ||
            stored === "full" ||
            stored === "normal" ||
            stored === "reduced" ||
            stored === "off"
          ) {
            // V2 stored "full"; V3 calls that explicit state "normal".
            // A bare legacy "auto" (never an explicit choice) now simply
            // remains AUTO — the default — instead of being forced to NORMAL.
            if (stored === "full") setMotionPreference("normal");
            else setMotionPreference(stored);
          }
        }
      } catch {
        // Storage may be blocked; AUTO remains the safe default.
      }
      setPreferenceHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!preferenceHydrated) return;
    try {
      window.localStorage.setItem(PREF_KEY, motionPreference);
    } catch {
      // Non-fatal: the in-memory preference still applies for this visit.
    }
  }, [motionPreference, preferenceHydrated]);

  // One global data attribute keeps CSS and JS motion states aligned.
  useEffect(() => {
    document.documentElement.dataset.motion = motionOff ? "off" : motion;
  }, [motion, motionOff]);

  // A single passive pointer writer feeds both buses. Touch never drives
  // parallax; touch interaction remains available through native controls.
  useEffect(() => {
    let lastX = 0;
    let lastY = 0;
    let lastTime = performance.now();
    let hasLast = false;
    const onMove = (event: PointerEvent) => {
      const x = (event.clientX / window.innerWidth) * 2 - 1;
      const y = (event.clientY / window.innerHeight) * 2 - 1;
      if (event.pointerType !== "touch") motionBus.setPointer(x, y);
      const now = performance.now();
      const dt = Math.max(8, now - lastTime) / 1000;
      const vx = hasLast ? (x - lastX) / dt : 0;
      const vy = hasLast ? (y - lastY) / dt : 0;
      lastX = x;
      lastY = y;
      lastTime = now;
      hasLast = true;
      // Touch tap-hold is handled by the DOM component; pointer velocity here
      // only feeds the liquid reveal when the visitor is actually moving.
      effectBus.setLiquid(x, y, event.pointerType === "touch" ? 0 : vx, event.pointerType === "touch" ? 0 : vy);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [motionBus, effectBus]);

  const update = useCallback((patch: Partial<InternalState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const setSection = useCallback(
    (section: Section) =>
      update({ section, inspectorOpen: false, activeStation: null, selected: null }),
    [update],
  );
  const setActiveStation = useCallback(
    (activeStation: ProjectSlug | null) => update({ activeStation, selected: activeStation }),
    [update],
  );
  const setHovered = useCallback(
    (hovered: StationId | null) => update({ hovered }),
    [update],
  );
  const setSelected = useCallback(
    (selected: StationId | null) => update({ selected }),
    [update],
  );
  const setInspectorOpen = useCallback(
    (inspectorOpen: boolean) => update({ inspectorOpen }),
    [update],
  );
  const setCalibrationDone = useCallback(
    (calibrationDone: boolean) => update({ calibrationDone }),
    [update],
  );
  const setScrollProgress = useCallback(
    (scrollProgress: number) => update({ scrollProgress }),
    [update],
  );
  const skipArrival = useCallback(
    () => update({ calibrationDone: true }),
    [update],
  );
  const choosePreference = useCallback((next: MotionPreference) => {
    preferenceTouched.current = true;
    try {
      if (next === "auto") window.localStorage.setItem(AUTO_EXPLICIT_KEY, "1");
      else window.localStorage.removeItem(AUTO_EXPLICIT_KEY);
    } catch {
      // Storage may be blocked; the in-memory preference still applies.
    }
    setMotionPreference(next);
  }, []);

  // Backwards-compatible alias used by existing consumers and tests.
  const setMotion = useCallback(
    (next: MotionSetting) => choosePreference(next === "full" ? "normal" : next),
    [choosePreference],
  );

  const value = useMemo<FieldContextValue>(() => {
    const sceneMode = state.inspectorOpen
      ? "inspector"
      : state.section === "research"
        ? "stations"
        : state.section === "field"
          ? "field"
          : "quiet";
    return {
      state: {
        ...state,
        media,
        motion,
        motionPreference,
        motionOff,
        sceneMode,
      },
      motionBus,
      effectBus,
      setSection,
      setActiveStation,
      setHovered,
      setSelected,
      setInspectorOpen,
      setMotion,
      setMotionPreference: choosePreference,
      setCalibrationDone,
      setScrollProgress,
      skipArrival,
      preferenceHydrated,
    };
  }, [
    state,
    media,
    motion,
    motionPreference,
    motionOff,
    motionBus,
    effectBus,
    setSection,
    setActiveStation,
    setHovered,
    setSelected,
    setInspectorOpen,
    setMotion,
    choosePreference,
    setCalibrationDone,
    setScrollProgress,
    skipArrival,
    preferenceHydrated,
  ]);

  return <FieldContext.Provider value={value}>{children}</FieldContext.Provider>;
}

export function useField(): FieldContextValue {
  const ctx = useContext(FieldContext);
  if (!ctx) throw new Error("useField must be used inside <FieldProvider>");
  return ctx;
}
