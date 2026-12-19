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
          borderRadius: 40,
          background: "linear-gradient(135deg, #090a10 0%, #3730a3 55%, #4f46e5 100%)",
          color: "#ffffff",
          fontWeight: 900,
        }}
      >
        <div style={{ fontSize: 76, letterSpacing: "-0.05em", lineHeight: 1 }}>iP</div>
        <div style={{ fontSize: 18, letterSpacing: "0.2em", marginTop: 8, opacity: 0.85 }}>
          IPALACE
        </div>
      </div>
    ),
    { ...size }
  );
}
