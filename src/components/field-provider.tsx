"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  FieldState,
  MotionSetting,
  ProjectSlug,
  Section,
  StationId,
} from "@/types";
import { useMediaMode, useReducedMotion } from "@/hooks/useEnvironment";

interface FieldContextValue {
  state: FieldState;
  setSection: (section: Section) => void;
  setActiveStation: (station: ProjectSlug | null) => void;
  setHovered: (station: StationId | null) => void;
  setSelected: (station: StationId | null) => void;
  setInspectorOpen: (open: boolean) => void;
  setMotion: (motion: MotionSetting) => void;
  setCalibrationDone: (done: boolean) => void;
  setScrollProgress: (progress: number) => void;
}

const FieldContext = createContext<FieldContextValue | null>(null);

type InternalState = Omit<FieldState, "media" | "motion" | "sceneMode">;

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
  const [motionOverride, setMotionOverride] = useState<MotionSetting | null>(null);
  const media = useMediaMode();
  const prefersReduced = useReducedMotion();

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
  const setMotion = useCallback((motion: MotionSetting) => setMotionOverride(motion), []);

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
        motion: motionOverride ?? (prefersReduced ? "reduced" : "full"),
        sceneMode,
      },
      setSection,
      setActiveStation,
      setHovered,
      setSelected,
      setInspectorOpen,
      setMotion,
      setCalibrationDone,
      setScrollProgress,
    };
  }, [
    state,
    media,
    prefersReduced,
    motionOverride,
    setSection,
    setActiveStation,
    setHovered,
    setSelected,
    setInspectorOpen,
    setMotion,
    setCalibrationDone,
    setScrollProgress,
  ]);

  return <FieldContext.Provider value={value}>{children}</FieldContext.Provider>;
}

export function useField(): FieldContextValue {
  const ctx = useContext(FieldContext);
  if (!ctx) throw new Error("useField must be used inside <FieldProvider>");
  return ctx;
}
