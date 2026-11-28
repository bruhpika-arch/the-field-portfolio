"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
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
}

const FieldContext = createContext<FieldContextValue | null>(null);

const initialState: FieldState = {
  section: "field",
  activeStation: null,
  hovered: null,
  selected: null,
  inspectorOpen: false,
  motion: "full",
  media: "desktop",
  calibrationDone: false,
  sceneMode: "field",
};

export function FieldProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<FieldState>(initialState);
  const media = useMediaMode();
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    setState((prev) => ({
      ...prev,
      media,
      motion: prefersReduced ? "reduced" : prev.motion,
    }));
  }, [media, prefersReduced]);

  const update = useCallback((patch: Partial<FieldState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const value = useMemo<FieldContextValue>(() => {
    const sceneMode = state.inspectorOpen
      ? "inspector"
      : state.section === "research"
        ? "stations"
        : state.section === "field"
          ? "field"
          : "quiet";
    return {
      state: { ...state, sceneMode },
      setSection: (section) =>
        update({ section, inspectorOpen: false, activeStation: null, selected: null }),
      setActiveStation: (activeStation) => update({ activeStation, selected: activeStation }),
      setHovered: (hovered) => update({ hovered }),
      setSelected: (selected) => update({ selected }),
      setInspectorOpen: (inspectorOpen) => update({ inspectorOpen }),
      setMotion: (motion) => update({ motion }),
      setCalibrationDone: (calibrationDone) => update({ calibrationDone }),
    };
  }, [state, update]);

  return <FieldContext.Provider value={value}>{children}</FieldContext.Provider>;
}

export function useField(): FieldContextValue {
  const ctx = useContext(FieldContext);
  if (!ctx) throw new Error("useField must be used inside <FieldProvider>");
  return ctx;
}
