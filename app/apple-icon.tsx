import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#0c0b09",
          color: "#f3eee4",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: -20,
            top: 48,
            width: 140,
            height: 18,
            background: "#d6ff3f",
            transform: "rotate(-10deg)",
            display: "flex",
          }}
        />
        <div
          style={{
            display: "flex",
            fontSize: 72,
            fontWeight: 800,
            letterSpacing: "-0.08em",
            lineHeight: 1,
            color: "#d6ff3f",
          }}
        >
          G
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 8,
            fontSize: 14,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            opacity: 0.7,
          }}
        >
          Wrap
        </div>
      </div>
    ),
    { ...size },
  );
}
