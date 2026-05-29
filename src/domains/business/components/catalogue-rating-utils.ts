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

/** Shown in UI when there are no reviews yet (instead of “no rating” copy). */
export function displayAverageRating(
  averageRating: number | null,
  reviewCount: number,
): string {
  if (hasCatalogueItemRating({ averageRating, reviewCount })) {
    return formatAverageRating(averageRating!);
  }
  return "0";
}
