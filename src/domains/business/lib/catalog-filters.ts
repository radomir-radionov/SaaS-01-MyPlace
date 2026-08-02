import { canonicalizeBusinessCategory } from "@/domains/business/lib/canonicalize-business-category";

/** Category filter match (same rules as server catalog browse). */
export function categoryMatchesFilter(
  businessCategory: string,
  filterCategory: string[] | undefined,
): boolean {
  if (!filterCategory?.length) return true;
  const business = canonicalizeBusinessCategory(businessCategory).toLowerCase();
  return filterCategory.some((raw) => {
    const needle = canonicalizeBusinessCategory(raw).trim().toLowerCase();
    if (!needle) return false;
    return business === needle;
  });
}

export function parseMultiValueParam(
  searchParams: Pick<URLSearchParams, "getAll">,
  key: string,
): string[] {
  const rawValues = searchParams.getAll(key);
  if (rawValues.length === 0) return [];

  const values = rawValues
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter((value) => value.length > 0);

  return [...new Set(values)];
}

export function withParamArray(
  params: URLSearchParams,
  key: string,
  values: readonly string[],
): void {
  params.delete(key);
  values.forEach((value) => params.append(key, value));
}

type HomeCatalogUrlState = Readonly<{
  input: string;
  kind: string;
  category: readonly string[];
  location: readonly string[];
}>;

/** Builds the home catalog query string (no leading `?`). */
export function buildHomeCatalogSearchQuery({
  input,
  kind,
  category,
  location,
}: HomeCatalogUrlState): string {
  const nextParams = new URLSearchParams();
  if (input.trim().length > 0) {
    nextParams.set("q", input);
  }
  if (kind !== "businesses") {
    nextParams.set("kind", kind);
  }
  withParamArray(nextParams, "category", category);
  withParamArray(nextParams, "location", location);
  return nextParams.toString();
}

import { replaceBrowserUrl } from "@/shared/lib/replace-browser-url";

export { replaceBrowserUrl as replaceHomeCatalogUrl };
