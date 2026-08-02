import {
  buildOpenStreetMapEmbedUrl,
  type MapCenter,
} from "@/domains/business/lib/map-embed";

const NOMINATIM_SEARCH_ENDPOINT = "https://nominatim.openstreetmap.org/search";
const NOMINATIM_REVERSE_ENDPOINT = "https://nominatim.openstreetmap.org/reverse";
const USER_AGENT = "PageBuilder/1.0 (business-location-preview)";
/** Nominatim usage policy: at most one request per second. */
const NOMINATIM_MIN_INTERVAL_MS = 1_100;

let lastNominatimRequestAt = 0;
let nominatimQueue: Promise<void> = Promise.resolve();

function scheduleNominatimRequest(): Promise<void> {
  const run = async () => {
    const now = Date.now();
    const wait = NOMINATIM_MIN_INTERVAL_MS - (now - lastNominatimRequestAt);
    if (wait > 0) {
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
    lastNominatimRequestAt = Date.now();
  };
  const scheduled = nominatimQueue.then(run);
  nominatimQueue = scheduled.catch(() => undefined);
  return scheduled;
}

async function fetchNominatim(
  url: string,
  init?: RequestInit,
): Promise<Response> {
  await scheduleNominatimRequest();
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json",
      "Accept-Language": "ru,en",
      ...init?.headers,
    },
  });
  if (response.status !== 429) return response;
  await new Promise((resolve) => setTimeout(resolve, NOMINATIM_MIN_INTERVAL_MS));
  await scheduleNominatimRequest();
  return fetch(url, {
    ...init,
    cache: "no-store",
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json",
      "Accept-Language": "ru,en",
      ...init?.headers,
    },
  });
}

export type MapCoordinates = MapCenter;

type NominatimSearchResult = {
  lat: string;
  lon: string;
};

type NominatimReverseResult = {
  display_name?: string;
  address?: Record<string, string>;
  error?: string;
};

export type ReverseGeocodeResult = {
  locality: string;
  formattedAddress: string;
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

  const response = await fetchNominatim(url.toString());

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

export function formattedAddressFromNominatimResult(
  result: NominatimReverseResult,
): string {
  if (result.error?.trim()) return "";

  const displayName = result.display_name?.trim();
  if (displayName) return displayName;

  const address = result.address;
  if (!address) return "";

  const streetLine = [address.road, address.house_number]
    .filter(Boolean)
    .join(" ")
    .trim();
  const line =
    streetLine ||
    address.pedestrian?.trim() ||
    address.footway?.trim() ||
    address.amenity?.trim() ||
    "";

  const locality = localityFromNominatimAddress(address);
  const parts = [
    line,
    address.suburb ?? address.neighbourhood ?? address.quarter,
    locality,
    address.country,
  ]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part));

  return parts.join(", ");
}

export async function reverseGeocodeCoordinates(
  lat: number,
  lon: number,
): Promise<ReverseGeocodeResult | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  const url = new URL(NOMINATIM_REVERSE_ENDPOINT);
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lon));
  url.searchParams.set("format", "json");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("zoom", "18");

  const response = await fetchNominatim(url.toString());

  if (!response.ok) return null;

  let result: NominatimReverseResult;
  try {
    result = (await response.json()) as NominatimReverseResult;
  } catch {
    return null;
  }

  const locality = localityFromNominatimAddress(result.address);
  const formattedAddress = formattedAddressFromNominatimResult(result);
  if (!formattedAddress) return null;

  return {
    locality: locality || formattedAddress,
    formattedAddress,
  };
}
