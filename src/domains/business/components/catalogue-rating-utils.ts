export type CatalogueRatingFields = {
  averageRating: number | null;
  reviewCount: number;
};

export function hasCatalogueItemRating(item: CatalogueRatingFields): boolean {
  return item.averageRating != null && item.reviewCount > 0;
}

export function formatAverageRating(avg: number): string {
  return Math.abs(avg - Math.round(avg)) < 0.05
    ? String(Math.round(avg))
    : avg.toFixed(1);
}

/** Formatted average when reviews exist; otherwise `null` for empty-state UI. */
export function displayAverageRating(
  averageRating: number | null,
  reviewCount: number,
): string | null {
  if (hasCatalogueItemRating({ averageRating, reviewCount })) {
    return formatAverageRating(averageRating!);
  }
  return null;
}
