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
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(160deg, #0b1b33 0%, #163258 100%)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 14,
            height: 96,
          }}
        >
          <div style={{ width: 26, height: 44, background: "#34d399", borderRadius: 8, opacity: 0.55 }} />
          <div style={{ width: 26, height: 70, background: "#34d399", borderRadius: 8, opacity: 0.85 }} />
          <div style={{ width: 26, height: 96, background: "#f5b83d", borderRadius: 8 }} />
        </div>
      </div>
    ),
    { ...size }
  );
}
