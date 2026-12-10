import { ImageResponse } from "next/og";

export const alt = "TaskLink — Great work starts with clarity";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#F7F6F2",
        color: "#222320",
        padding: 80,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 20,
          fontSize: 36,
          fontWeight: 700,
        }}
      >
        <svg width="48" height="48" viewBox="0 0 32 32">
          <rect width="32" height="32" rx="8" fill="#B6452B" />

          <path
            d="M8 16L13 21L24 10 M8 10H15 M19 22H24"
            fill="none"
            stroke="white"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        TaskLink
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 88,
          fontWeight: 800,
          lineHeight: 1.05,
          letterSpacing: "-5px",
        }}
      >
        <span>Great work starts</span>

        <div style={{ display: "flex", gap: 20 }}>
          <span>with</span>
          <span style={{ color: "#B6452B" }}>clarity.</span>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          fontSize: 28,
          color: "#77746D",
        }}
      >
        Projects. Tasks. Teams. Connected.
      </div>
    </div>,
    size,
  );
}
