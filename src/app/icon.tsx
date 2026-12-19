import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 16,
          background: "linear-gradient(135deg, #090a10 0%, #4f46e5 100%)",
          color: "#ffffff",
          fontSize: 32,
          fontWeight: 900,
          letterSpacing: "-0.04em",
        }}
      >
        iP
      </div>
    ),
    { ...size }
  );
}
