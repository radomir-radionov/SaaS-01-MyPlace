import {
  buildOpenStreetMapEmbedUrl,
  type MapCenter,
} from "@/domains/business/lib/map-embed";

const NOMINATIM_ENDPOINT = "https://nominatim.openstreetmap.org/search";
const USER_AGENT = "PageBuilder/1.0 (business-location-preview)";

export type MapCoordinates = MapCenter;

type NominatimResult = {
  lat: string;
  lon: string;
};

export { buildOpenStreetMapEmbedUrl };

export async function geocodeAddress(
  address: string,
): Promise<MapCoordinates | null> {
  const query = address.trim();
  if (query.length < 3) return null;

  const url = new URL(NOMINATIM_ENDPOINT);
  url.searchParams.set("q", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");

  const response = await fetch(url.toString(), {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json",
    },
    next: { revalidate: 60 * 60 * 24 },
  });

  if (!response.ok) return null;

  const results = (await response.json()) as NominatimResult[];
  const hit = results[0];
  if (!hit) return null;

  const lat = Number.parseFloat(hit.lat);
  const lon = Number.parseFloat(hit.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  return { lat, lon };
}
