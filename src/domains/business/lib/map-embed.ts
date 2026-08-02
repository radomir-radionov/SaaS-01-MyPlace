export type MapCenter = {
  lat: number;
  lon: number;
};

/** Default map viewport when no address or coordinates are set (Minsk). */
export const DEFAULT_MAP_CENTER: MapCenter = {
  lat: 53.9023,
  lon: 27.5619,
};

export type StaticMapImageOptions = {
  width?: number;
  height?: number;
  zoom?: number;
};

/** Default preview size — matches location card width at ~2× DPR without overserving bytes. */
export const STATIC_MAP_DEFAULT_WIDTH = 512;
export const STATIC_MAP_DEFAULT_HEIGHT = 320;
export const STATIC_MAP_DEFAULT_ZOOM = 16;

export function buildOpenStreetMapEmbedUrl(
  lat: number,
  lon: number,
  delta = 0.014,
): string {
  const south = lat - delta;
  const north = lat + delta;
  const west = lon - delta;
  const east = lon + delta;
  const bbox = `${west},${south},${east},${north}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat}%2C${lon}`;
}

/** Static preview image (no iframe chrome). Served via our API for consistent sizing. */
export function buildStaticMapImageUrl(
  lat: number,
  lon: number,
  options: StaticMapImageOptions = {},
): string {
  const width = options.width ?? STATIC_MAP_DEFAULT_WIDTH;
  const height = options.height ?? STATIC_MAP_DEFAULT_HEIGHT;
  const zoom = options.zoom ?? STATIC_MAP_DEFAULT_ZOOM;
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    w: String(width),
    h: String(height),
    z: String(zoom),
  });
  return `/api/maps/static?${params}`;
}
