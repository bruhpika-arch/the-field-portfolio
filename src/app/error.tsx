"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Field system error:", error);
  }, [error]);

  return (
    <section
      role="alert"
      aria-labelledby="error-title"
      style={{
        minHeight: "100svh",
        display: "grid",
        alignContent: "center",
        justifyItems: "start",
        gap: 18,
        padding: "140px clamp(24px, 6vw, 96px)",
      }}
    >
      <p style={{ fontFamily: "var(--font-instrument)", fontSize: 11, letterSpacing: "0.18em", color: "var(--alloy)" }}>
        FIELD / ERROR — INSTRUMENT FAULT
      </p>
      <h1 id="error-title" style={{ fontFamily: "var(--font-display)", fontSize: "clamp(2.4rem, 7vw, 5rem)", margin: 0, color: "var(--frost)" }}>
        Observation interrupted.
      </h1>
      <p style={{ color: "var(--alloy)", maxWidth: "52ch", lineHeight: 1.7, margin: 0 }}>
        The interface encountered an unexpected fault. The research content remains available; you can also re-initialise this view.
      </p>
      <button type="button" onClick={reset} style={{ minHeight: 44, padding: "0 18px", cursor: "pointer" }}>
        Re-initialise view
      </button>
    </section>
  );
}
