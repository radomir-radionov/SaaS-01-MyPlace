import type { MapCenter } from "@/domains/business/lib/map-embed";

export function buildOpenStreetMapSearchUrl(query: string): string {
  const trimmed = query.trim();
  if (!trimmed) return "https://www.openstreetmap.org";
  return `https://www.openstreetmap.org/search?query=${encodeURIComponent(trimmed)}`;
}

export function buildOpenStreetMapPlaceUrl(center: MapCenter): string {
  return `https://www.openstreetmap.org/?mlat=${center.lat}&mlon=${center.lon}#map=16/${center.lat}/${center.lon}`;
}

const YANDEX_MAPS_BASE = "https://yandex.ru/maps/";

export function buildYandexMapsSearchUrl(query: string): string {
  const trimmed = query.trim();
  if (!trimmed) return YANDEX_MAPS_BASE;
  const url = new URL(YANDEX_MAPS_BASE);
  url.searchParams.set("text", trimmed);
  return url.toString();
}

/** Yandex Maps expects longitude,latitude in `ll` and `pt`. */
export function buildYandexMapsPlaceUrl(center: MapCenter): string {
  const { lat, lon } = center;
  const url = new URL(YANDEX_MAPS_BASE);
  url.searchParams.set("ll", `${lon},${lat}`);
  url.searchParams.set("z", "16");
  url.searchParams.set("pt", `${lon},${lat}`);
  return url.toString();
}
