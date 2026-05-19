import {
  buildOpenStreetMapEmbedUrl,
  type MapCenter,
} from "@/domains/business/lib/map-embed";

const NOMINATIM_SEARCH_ENDPOINT = "https://nominatim.openstreetmap.org/search";
const NOMINATIM_REVERSE_ENDPOINT = "https://nominatim.openstreetmap.org/reverse";
const USER_AGENT = "PageBuilder/1.0 (business-location-preview)";

export type MapCoordinates = MapCenter;

type NominatimSearchResult = {
  lat: string;
  lon: string;
};

type NominatimReverseResult = {
  address?: Record<string, string>;
};

export { buildOpenStreetMapEmbedUrl };

export async function geocodeAddress(
  address: string,
): Promise<MapCoordinates | null> {
  const query = address.trim();
  if (query.length < 3) return null;

  const url = new URL(NOMINATIM_SEARCH_ENDPOINT);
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

  const results = (await response.json()) as NominatimSearchResult[];
  const hit = results[0];
  if (!hit) return null;

  const lat = Number.parseFloat(hit.lat);
  const lon = Number.parseFloat(hit.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  return { lat, lon };
}

export function localityFromNominatimAddress(
  address: Record<string, string> | undefined,
): string {
  if (!address) return "";
  return (
    address.city ??
    address.town ??
    address.village ??
    address.municipality ??
    address.county ??
    address.state ??
    ""
  ).trim();
}

export async function reverseGeocodeCoordinates(
  lat: number,
  lon: number,
): Promise<string | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  const url = new URL(NOMINATIM_REVERSE_ENDPOINT);
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lon));
  url.searchParams.set("format", "json");

  const response = await fetch(url.toString(), {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json",
    },
    next: { revalidate: 60 * 60 * 24 },
  });

  if (!response.ok) return null;

  const result = (await response.json()) as NominatimReverseResult;
  const locality = localityFromNominatimAddress(result.address);
  return locality || null;
}
