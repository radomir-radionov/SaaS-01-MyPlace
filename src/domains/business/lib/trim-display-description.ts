export const DESCRIPTION_PREVIEW_LIMIT = 170;
export const DESCRIPTION_MAX_LENGTH = 600;

export function trimDisplayDescription(raw: string | null | undefined): string {
  const trimmed = raw?.trim() ?? "";
  if (trimmed.length <= DESCRIPTION_MAX_LENGTH) return trimmed;
  return `${trimmed.slice(0, DESCRIPTION_MAX_LENGTH).trimEnd()}…`;
}
