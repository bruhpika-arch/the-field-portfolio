import { ImageResponse } from "next/og";

export const alt = "THE FIELD — Harshith Bhardwaz Kenkari";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0A1013",
          padding: "72px 80px",
          color: "#E6ECEB",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 20, letterSpacing: 6, color: "#A9B9BC" }}>
          <span>FIELD SYSTEM / HBK</span>
          <span>00 / 04</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", fontSize: 104, fontWeight: 600, letterSpacing: -5, lineHeight: 1 }}>
            THE FIELD
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#A9B9BC" }}>
            Harshith Bhardwaz Kenkari
          </div>
          <div style={{ display: "flex", fontSize: 20, color: "#91BEB4", letterSpacing: 2 }}>
            COMPUTATIONAL MODELLING / APPLIED AI
          </div>
        </div>
        <div style={{ display: "flex", height: 2, width: "100%", background: "#91BEB4" }} />
      </div>
    ),
    size,
  );
}
