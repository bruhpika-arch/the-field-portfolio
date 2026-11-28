export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: "100svh",
        display: "grid",
        alignContent: "center",
        justifyItems: "start",
        gap: 14,
        padding: "140px clamp(24px, 6vw, 96px)",
        fontFamily: "var(--font-instrument)",
      }}
    >
      <span style={{ fontSize: 11, letterSpacing: "0.18em", color: "var(--alloy)" }}>
        FIELD SYSTEM / HBK
      </span>
      <span style={{ fontSize: 13, letterSpacing: "0.14em", color: "var(--frost)" }}>
        INITIALISING OBSERVATION FIELD
      </span>
      <span aria-hidden="true" style={{ width: 180, height: 1, background: "var(--glacier)", transformOrigin: "left" }} />
    </div>
  );
}
