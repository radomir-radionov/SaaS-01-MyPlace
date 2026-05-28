/** Best-effort label from a stored image URL (e.g. uploaded object path). */
export function displayNameFromImageUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const segment = new URL(trimmed).pathname.split("/").filter(Boolean).pop();
    if (!segment) return null;
    return decodeURIComponent(segment);
  } catch {
    const segment = trimmed.split("/").filter(Boolean).pop();
    return segment ? decodeURIComponent(segment) : trimmed;
  }
}
