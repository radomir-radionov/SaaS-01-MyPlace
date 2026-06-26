import { ImageResponse } from "next/og";

export const alt = "MyPlace";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          backgroundColor: "#0f172a",
          color: "#f8fafc",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div style={{ fontSize: 72, fontWeight: 700 }}>MyPlace</div>
        <div style={{ fontSize: 28, marginTop: 20, opacity: 0.85, maxWidth: 800, textAlign: "center" }}>
          Simple pages for services and products
        </div>
      </div>
    ),
    { ...size },
  );
}
