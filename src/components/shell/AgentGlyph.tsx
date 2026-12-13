"use client";

import type { SwarmAgentId } from "@/types";

/** Distinct glyph per agent (Swarm Construction §3 visual identities). */
export function AgentGlyph({ id }: { id: SwarmAgentId }) {
  const common = {
    className: "field-swarm__cursor-arrow",
    viewBox: "0 0 24 28",
    "aria-hidden": true,
    focusable: false,
  } as const;
  switch (id) {
    case "structure":
      return (
        <svg {...common}>
          <path d="M4 2 L21 13 L12 15 L15 24 L11 26 L8 17 L4 22 Z" />
          <circle cx="17" cy="8" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case "data":
      return (
        <svg {...common}>
          <path d="M4 2 L21 13 L12 15 L15 24 L11 26 L8 17 L4 22 Z" />
          <path d="M20 6v4M22 9H18" stroke="currentColor" strokeWidth="1.4" fill="none" />
        </svg>
      );
    case "type":
      return (
        <svg {...common}>
          <path d="M4 2 L21 13 L12 15 L15 24 L11 26 L8 17 L4 22 Z" />
          <path d="M14 22h9M16 25h7" stroke="currentColor" strokeWidth="1.3" fill="none" />
        </svg>
      );
    case "geometry":
      return (
        <svg {...common}>
          <path d="M4 2 L21 13 L12 15 L15 24 L11 26 L8 17 L4 22 Z" />
          <path d="M17 4h5v5M22 19v5h-5M7 24H2v-5" stroke="currentColor" strokeWidth="1.3" fill="none" />
        </svg>
      );
    case "cartographer":
      return (
        <svg {...common}>
          <circle cx="12" cy="14" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 2v6M12 20v6M2 14h6M16 14h6" stroke="currentColor" strokeWidth="1.6" fill="none" />
          <circle cx="12" cy="14" r="1.6" />
        </svg>
      );
    case "signal":
      return (
        <svg {...common}>
          <rect x="6" y="6" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 1v5M12 22v5M1 12h5M18 12h5" stroke="currentColor" strokeWidth="1.4" fill="none" />
          <path d="M9 9l6 6M15 9l-6 6" stroke="currentColor" strokeWidth="1" fill="none" />
        </svg>
      );
    case "research":
      return (
        <svg {...common}>
          <path d="M12 2 L22 24 L12 19 L2 24 Z" />
          <circle cx="12" cy="14" r="1.8" fill="var(--void)" />
        </svg>
      );
    case "supervisor":
      return (
        <svg {...common} className="field-swarm__cursor-arrow field-swarm__cursor-arrow--large">
          <path d="M4 2 L21 13 L12 15 L15 24 L11 26 L8 17 L4 22 Z" />
          <circle cx="17" cy="8" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="17" cy="8" r="1.4" />
        </svg>
      );
  }
}

