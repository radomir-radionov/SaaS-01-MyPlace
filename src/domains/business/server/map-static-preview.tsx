import type { ReactNode } from "react";
import { ImageResponse } from "next/og";
import {
  fetchCartoTile,
  latLonToWorldPixel,
  TILE_SIZE,
} from "@/domains/business/server/map-tile";
import { encodeMapPreviewWebp } from "@/domains/business/server/map-static-encoding";
import {
  STATIC_MAP_DEFAULT_HEIGHT,
  STATIC_MAP_DEFAULT_WIDTH,
  STATIC_MAP_DEFAULT_ZOOM,
} from "@/domains/business/lib/map-embed";

export type StaticMapPreviewOptions = {
  lat: number;
  lon: number;
  width?: number;
  height?: number;
  zoom?: number;
};

export type StaticMapProvider = "carto";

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
  const width = options.width ?? STATIC_MAP_DEFAULT_WIDTH;
  const height = options.height ?? STATIC_MAP_DEFAULT_HEIGHT;
  const zoom = options.zoom ?? STATIC_MAP_DEFAULT_ZOOM;
  const { lat, lon } = options;

  const pngBuffer = await buildCartoStaticMap(lat, lon, width, height, zoom);
  if (!pngBuffer) return null;

  const webpBuffer = await encodeMapPreviewWebp(pngBuffer);
  return {
    buffer: webpBuffer.buffer as ArrayBuffer,
    provider: "carto",
  };
}
