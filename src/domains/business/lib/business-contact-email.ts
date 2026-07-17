const OWNER_PLACEHOLDER_EMAIL_RE = /^owner-[a-z0-9-]+@example\.com$/i;

/** Internal unique email generated at page create before the owner sets a public contact. */
export function isOwnerPlaceholderBusinessEmail(email: string): boolean {
  return OWNER_PLACEHOLDER_EMAIL_RE.test(email.trim());
}

/** Contact email shown in owner UI; falls back to the signed-in owner when still unset. */
export function resolveDefaultBusinessContactEmail(
  storedEmail: string,
  ownerEmail?: string | null,
): string {
  const stored = storedEmail.trim();
  const owner = ownerEmail?.trim() ?? "";
  if (stored && !isOwnerPlaceholderBusinessEmail(stored)) {
    return stored;
  }
  return owner || stored;
}
