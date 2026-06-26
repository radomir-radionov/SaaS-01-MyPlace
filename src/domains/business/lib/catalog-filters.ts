/** Category filter match (same rules as server catalog browse). */
export function categoryMatchesFilter(
  businessCategory: string,
  filterCategory: string[] | undefined,
): boolean {
  if (!filterCategory?.length) return true;
  const business = businessCategory.trim().toLowerCase();
  return filterCategory.some((raw) => {
    const needle = raw.trim().toLowerCase();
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
