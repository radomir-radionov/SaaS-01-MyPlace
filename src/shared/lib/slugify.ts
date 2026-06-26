/** Lowercase URL slug from a display name (ASCII letters, digits, hyphens). */
export function slugify(name: string, maxLength = 48): string {
  const base = name
    .toLowerCase()
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength);
  return base || "item";
}

/** Ensure slug is unique within an existing set (append -2, -3, …). */
export function dedupeSlug(base: string, existing: ReadonlySet<string>): string {
  if (!existing.has(base)) return base;
  let index = 2;
  while (existing.has(`${base}-${index}`)) {
    index += 1;
  }
  return `${base}-${index}`;
}

/** Random suffix for one-off business page slugs at creation time. */
export function uniqueSlug(base: string): string {
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base}-${suffix}`;
}
