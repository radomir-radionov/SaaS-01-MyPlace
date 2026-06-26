const DEFAULT_META_DESCRIPTION_MAX = 155;

/** Trim text for HTML meta description (word-safe when possible). */
export function truncateMetaDescription(
  text: string,
  maxLength = DEFAULT_META_DESCRIPTION_MAX,
): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  if (trimmed.length <= maxLength) return trimmed;

  const slice = trimmed.slice(0, maxLength);
  const lastSpace = slice.lastIndexOf(" ");
  if (lastSpace > maxLength * 0.6) {
    return `${slice.slice(0, lastSpace).trimEnd()}…`;
  }
  return `${slice.trimEnd()}…`;
}
