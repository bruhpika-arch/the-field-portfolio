import Link from "next/link";

export default function NotFound() {
  return (
    <section
      aria-labelledby="not-found-title"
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
        FIELD / ERROR — NO SIGNAL
      </p>
      <h1 id="not-found-title" style={{ fontFamily: "var(--font-display)", fontSize: "clamp(2.4rem, 7vw, 5rem)", margin: 0, color: "var(--frost)" }}>
        Coordinate not found.
      </h1>
      <p style={{ color: "var(--alloy)", maxWidth: "52ch", lineHeight: 1.7, margin: 0 }}>
        The requested position does not exist in this observation field. Return to the aperture or open the research index.
      </p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Link href="/">Return to field ↗</Link>
        <Link href="/research">Research index ↗</Link>
      </div>
    </section>
  );
}
