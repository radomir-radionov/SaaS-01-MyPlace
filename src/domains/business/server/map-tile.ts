const TILE_FETCH_USER_AGENT = "PageBuilder/1.0 (business-location-preview)";

export const TILE_SIZE = 256;

export function latLonToTileXY(
  lat: number,
  lon: number,
  zoom: number,
): { x: number; y: number } {
  const latRad = (lat * Math.PI) / 180;
  const n = 2 ** zoom;
  const x = Math.floor(((lon + 180) / 360) * n);
  const y = Math.floor(
    ((1 -
      Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) /
      2) *
      n,
  );
  return { x, y };
}

export function latLonToWorldPixel(
  lat: number,
  lon: number,
  zoom: number,
): { x: number; y: number } {
  const scale = TILE_SIZE * 2 ** zoom;
  const x = ((lon + 180) / 360) * scale;
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const y =
    (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

/** Carto Voyager — clean, colorful basemap similar to Google Maps. */
export function buildCartoTileUrl(zoom: number, x: number, y: number): string {
  return `https://basemaps.cartocdn.com/rastertiles/voyager/${zoom}/${x}/${y}.png`;
}

export function buildOsmTileUrl(zoom: number, x: number, y: number): string {
  return `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`;
}

export async function fetchCartoTile(
  zoom: number,
  x: number,
  y: number,
): Promise<Response> {
  return fetch(buildCartoTileUrl(zoom, x, y), {
    headers: { "User-Agent": TILE_FETCH_USER_AGENT },
    next: { revalidate: 60 * 60 * 24 * 7 },
  });
}

export async function fetchOsmTile(
  zoom: number,
  x: number,
  y: number,
): Promise<Response> {
  return fetch(buildOsmTileUrl(zoom, x, y), {
    headers: { "User-Agent": TILE_FETCH_USER_AGENT },
    next: { revalidate: 60 * 60 * 24 * 7 },
  });
}
