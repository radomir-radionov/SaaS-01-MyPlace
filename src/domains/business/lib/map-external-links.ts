import type { MapCenter } from "@/domains/business/lib/map-embed";

export function buildOpenStreetMapSearchUrl(query: string): string {
  const trimmed = query.trim();
  if (!trimmed) return "https://www.openstreetmap.org";
  return `https://www.openstreetmap.org/search?query=${encodeURIComponent(trimmed)}`;
}

export function buildOpenStreetMapPlaceUrl(center: MapCenter): string {
  return `https://www.openstreetmap.org/?mlat=${center.lat}&mlon=${center.lon}#map=16/${center.lat}/${center.lon}`;
}
