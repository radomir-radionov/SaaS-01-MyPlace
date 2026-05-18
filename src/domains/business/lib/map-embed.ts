export type MapCenter = {
  lat: number;
  lon: number;
};

export type StaticMapImageOptions = {
  width?: number;
  height?: number;
  zoom?: number;
};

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
  const width = options.width ?? 640;
  const height = options.height ?? 400;
  const zoom = options.zoom ?? 16;
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    w: String(width),
    h: String(height),
    z: String(zoom),
  });
  return `/api/maps/static?${params}`;
}
