import type { MapCenter } from "@/domains/business/lib/map-embed";

export function buildGoogleMapsSearchUrl(query: string): string {
  const trimmed = query.trim();
  if (!trimmed) return "https://www.google.com/maps";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
}

export function buildGoogleMapsPlaceUrl(center: MapCenter): string {
  return `https://www.google.com/maps/search/?api=1&query=${center.lat},${center.lon}`;
}

export function buildYandexMapsSearchUrl(query: string): string {
  const trimmed = query.trim();
  if (!trimmed) return "https://yandex.com/maps";
  return `https://yandex.com/maps/?text=${encodeURIComponent(trimmed)}`;
}

export function buildYandexMapsPlaceUrl(center: MapCenter): string {
  return `https://yandex.com/maps/?pt=${center.lon},${center.lat}&z=16&l=map`;
}
