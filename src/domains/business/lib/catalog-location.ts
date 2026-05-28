/** City or locality label derived from a business address (last comma-separated segment). */
export function extractCatalogLocation(address: string): string {
  const trimmed = address.trim();
  if (!trimmed) return "";
  const parts = trimmed.split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length <= 1) return trimmed;
  return parts[parts.length - 1]!;
}

export function locationMatchesFilter(
  address: string,
  filterLocation: string[] | undefined,
): boolean {
  if (!filterLocation?.length) return true;
  const location = extractCatalogLocation(address).trim().toLowerCase();
  const addressValue = address.trim().toLowerCase();
  return filterLocation.some((raw) => {
    const needle = raw.trim().toLowerCase();
    if (!needle) return false;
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

/** Top localities by how many businesses use them (ties broken alphabetically). */
export function collectPopularCatalogLocations(
  addresses: string[],
  limit = 3,
): string[] {
  const counts = new Map<string, number>();
  for (const address of addresses) {
    const location = extractCatalogLocation(address);
    if (!location) continue;
    counts.set(location, (counts.get(location) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => {
      const byCount = b[1] - a[1];
      if (byCount !== 0) return byCount;
      return a[0].localeCompare(b[0], undefined, { sensitivity: "base" });
    })
    .slice(0, limit)
    .map(([location]) => location);
}
