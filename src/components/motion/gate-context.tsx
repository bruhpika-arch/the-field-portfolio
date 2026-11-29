"use client";

import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useField } from "@/components/field-provider";
import { createEffectsGate, type EffectsGate } from "./effects-gate";

const GateContext = createContext<EffectsGate | null>(null);

/** One gate per canvas, attached once. Lab previews own their own local gate. */
export function EffectsGateProvider({ children }: { children: ReactNode }) {
  const { effectBus } = useField();
  const gate = useMemo(() => createEffectsGate(effectBus), [effectBus]);

  useEffect(() => gate.attach(), [gate]);

  return <GateContext.Provider value={gate}>{children}</GateContext.Provider>;
}

/** Returns null outside a canvas (e.g. a lab preview using a local gate). */
export function useEffectsGate(): EffectsGate | null {
  return useContext(GateContext);
}
