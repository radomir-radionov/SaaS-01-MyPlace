/** Minimum businesses required for a city explore page to be indexable. */
export const EXPLORE_CITY_MIN_BUSINESSES = 3;

function parseAddressParts(address: string): string[] {
  return address
    .trim()
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

/** City from a comma-separated address (`street, city, country` → city). */
export function extractCatalogCity(address: string): string | null {
  const parts = parseAddressParts(address);
  if (parts.length >= 3) return parts[parts.length - 2] ?? null;
  if (parts.length === 2) return parts[parts.length - 1] ?? null;
  return null;
}

const STREET_LIKE_PATTERN =
  /^\d+\s|(?:\b(?:st|street|ave|avenue|rd|road|blvd|boulevard|lane|ln|dr|drive|way|court|ct)\b)/i;

/** Whether a label is suitable for city-level explore SEO (not a street token). */
export function isExploreEligibleCity(label: string): boolean {
  const trimmed = label.trim();
  if (!trimmed || trimmed.length < 2) return false;
  if (STREET_LIKE_PATTERN.test(trimmed)) return false;
  return true;
}

/** City or locality label for catalog filters (prefers parsed city). */
export function extractCatalogLocation(address: string): string {
  const city = extractCatalogCity(address);
  if (city) return city;

  const trimmed = address.trim();
  if (!trimmed) return "";
  const parts = parseAddressParts(address);
  if (parts.length <= 1) return trimmed;
  return parts[parts.length - 1]!;
}

export function locationMatchesFilter(
  address: string,
  filterLocation: string[] | undefined,
): boolean {
  if (!filterLocation?.length) return true;
  const city = extractCatalogCity(address)?.trim().toLowerCase() ?? "";
  const location = extractCatalogLocation(address).trim().toLowerCase();
  const addressValue = address.trim().toLowerCase();
  return filterLocation.some((raw) => {
    const needle = raw.trim().toLowerCase();
    if (!needle) return false;
    if (city && city === needle) return true;
    if (location && location === needle) return true;
    return addressValue.includes(needle);
  });
}

export function collectCatalogLocations(addresses: string[]): string[] {
  const set = new Set<string>();
  for (const address of addresses) {
    const location = extractCatalogLocation(address);
    if (location) set.add(location);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

export function collectCatalogCities(addresses: string[]): string[] {
  const set = new Set<string>();
  for (const address of addresses) {
    const city = extractCatalogCity(address);
    if (city && isExploreEligibleCity(city)) set.add(city);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

export function countBusinessesPerCatalogCity(
  addresses: string[],
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const address of addresses) {
    const city = extractCatalogCity(address);
    if (!city || !isExploreEligibleCity(city)) continue;
    counts.set(city, (counts.get(city) ?? 0) + 1);
  }
  return counts;
}

/** Cities with enough businesses to qualify for indexable explore pages. */
export function collectIndexableExploreCities(
  addresses: string[],
  minBusinesses = EXPLORE_CITY_MIN_BUSINESSES,
): string[] {
  const counts = countBusinessesPerCatalogCity(addresses);
  return [...counts.entries()]
    .filter(([, count]) => count >= minBusinesses)
    .sort((a, b) => {
      const byCount = b[1] - a[1];
      if (byCount !== 0) return byCount;
      return a[0].localeCompare(b[0], undefined, { sensitivity: "base" });
    })
    .map(([city]) => city);
}

/** Top cities by business count (for filter chips; city-only). */
export function collectPopularCatalogCities(
  addresses: string[],
  limit = 3,
): string[] {
  const counts = countBusinessesPerCatalogCity(addresses);
  return [...counts.entries()]
    .sort((a, b) => {
      const byCount = b[1] - a[1];
      if (byCount !== 0) return byCount;
      return a[0].localeCompare(b[0], undefined, { sensitivity: "base" });
    })
    .slice(0, limit)
    .map(([city]) => city);
}

/** @deprecated Use collectPopularCatalogCities for city-based surfaces. */
export function collectPopularCatalogLocations(
  addresses: string[],
  limit = 3,
): string[] {
  return collectPopularCatalogCities(addresses, limit);
}

export type ParsedBusinessPostalAddress = Readonly<{
  streetAddress?: string;
  addressLocality?: string;
  addressCountry?: string;
}>;

export function parseBusinessPostalAddress(
  address: string,
): ParsedBusinessPostalAddress {
  const parts = parseAddressParts(address);
  if (parts.length >= 3) {
    return {
      streetAddress: parts.slice(0, -2).join(", "),
      addressLocality: parts[parts.length - 2],
      addressCountry: parts[parts.length - 1],
    };
  }
  if (parts.length === 2) {
    return {
      streetAddress: parts[0],
      addressLocality: parts[1],
    };
  }
  const trimmed = address.trim();
  return trimmed ? { streetAddress: trimmed } : {};
}
