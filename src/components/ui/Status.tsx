import type { ReactNode } from "react";

export interface StatusProps {
  tone: "active" | "idle" | "warning";
  children: ReactNode;
}

/** Small mono signal readout with a tone marker. */
export function Status({ tone, children }: StatusProps) {
  return (
    <span className="field-status" data-tone={tone}>
      {children}
    </span>
  );
}
