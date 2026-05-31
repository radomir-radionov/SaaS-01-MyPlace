import type { ReactNode } from "react";
import { ImageResponse } from "next/og";
import {
  fetchCartoTile,
  latLonToWorldPixel,
  TILE_SIZE,
} from "@/domains/business/server/map-tile";

const GOOGLE_STATIC_MAPS = "https://maps.googleapis.com/maps/api/staticmap";

export type StaticMapPreviewOptions = {
  lat: number;
  lon: number;
  width?: number;
  height?: number;
  zoom?: number;
};

export type StaticMapProvider = "google" | "carto";

function getGoogleMapsApiKey(): string | undefined {
  return (
    process.env.GOOGLE_MAPS_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ||
    undefined
  );
}

async function fetchGoogleStaticMap(
  lat: number,
  lon: number,
  width: number,
  height: number,
  zoom: number,
  apiKey: string,
): Promise<ArrayBuffer | null> {
  const url = new URL(GOOGLE_STATIC_MAPS);
  url.searchParams.set("center", `${lat},${lon}`);
  url.searchParams.set("zoom", String(zoom));
  url.searchParams.set(
    "size",
    `${Math.min(width, 640)}x${Math.min(height, 640)}`,
  );
  url.searchParams.set("scale", "2");
  url.searchParams.set("maptype", "roadmap");
  url.searchParams.set("key", apiKey);

  const response = await fetch(url.toString(), {
    next: { revalidate: 60 * 60 * 24 },
  });
  if (!response.ok) return null;
  return response.arrayBuffer();
}

async function tileToDataUrl(
  zoom: number,
  x: number,
  y: number,
): Promise<string | null> {
  const response = await fetchCartoTile(zoom, x, y);
  if (!response.ok) return null;
  const buffer = await response.arrayBuffer();
  return `data:image/png;base64,${Buffer.from(buffer).toString("base64")}`;
}

async function buildCartoStaticMap(
  lat: number,
  lon: number,
  width: number,
  height: number,
  zoom: number,
): Promise<ArrayBuffer | null> {
  const center = latLonToWorldPixel(lat, lon, zoom);
  const cols = Math.ceil(width / TILE_SIZE) + 1;
  const rows = Math.ceil(height / TILE_SIZE) + 1;
  const startTileX = Math.floor(center.x / TILE_SIZE) - Math.floor(cols / 2);
  const startTileY = Math.floor(center.y / TILE_SIZE) - Math.floor(rows / 2);

  const compositeWidth = cols * TILE_SIZE;
  const compositeHeight = rows * TILE_SIZE;
  const offsetX = Math.round(center.x - startTileX * TILE_SIZE - width / 2);
  const offsetY = Math.round(center.y - startTileY * TILE_SIZE - height / 2);

  const tileNodes: ReactNode[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = startTileX + col;
      const y = startTileY + row;
      const dataUrl = await tileToDataUrl(zoom, x, y);
      if (!dataUrl) return null;
      tileNodes.push(
        // eslint-disable-next-line @next/next/no-img-element -- OG ImageResponse tile composite
        <img
          key={`${x}-${y}`}
          src={dataUrl}
          width={TILE_SIZE}
          height={TILE_SIZE}
          alt=""
          style={{
            width: TILE_SIZE,
            height: TILE_SIZE,
            display: "block",
          }}
        />,
      );
    }
  }

  const imageResponse = new ImageResponse(
    (
      <div
        style={{
          width,
          height,
          display: "flex",
          position: "relative",
          overflow: "hidden",
          backgroundColor: "#e8eaed",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: -offsetX,
            top: -offsetY,
            width: compositeWidth,
            height: compositeHeight,
            display: "flex",
            flexWrap: "wrap",
          }}
        >
          {tileNodes}
        </div>
      </div>
    ),
    { width, height },
  );

  return imageResponse.arrayBuffer();
}

export async function renderStaticMapPreview(
  options: StaticMapPreviewOptions,
): Promise<{ buffer: ArrayBuffer; provider: StaticMapProvider } | null> {
  const width = options.width ?? 640;
  const height = options.height ?? 400;
  const zoom = options.zoom ?? 16;
  const { lat, lon } = options;

  const googleKey = getGoogleMapsApiKey();
  if (googleKey) {
    const googleBuffer = await fetchGoogleStaticMap(
      lat,
      lon,
      width,
      height,
      zoom,
      googleKey,
    );
    if (googleBuffer) {
      return { buffer: googleBuffer, provider: "google" };
    }
  }

  const cartoBuffer = await buildCartoStaticMap(lat, lon, width, height, zoom);
  if (!cartoBuffer) return null;
  return { buffer: cartoBuffer, provider: "carto" };
}
