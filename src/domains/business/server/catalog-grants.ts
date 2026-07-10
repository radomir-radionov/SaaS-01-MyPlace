let loggedCatalogGrantMissing = false;

export function warnCatalogGrantMissingOnce(): void {
  if (loggedCatalogGrantMissing) return;
  loggedCatalogGrantMissing = true;
  console.warn(
    "[business] Supabase permission denied on catalog tables. " +
      "Run `supabase db push` or execute " +
      "supabase/migrations/20260512130000_grant_api_public_business_catalog.sql " +
      "in the SQL editor. Using in-memory demo until then.",
  );
}

export function isCatalogTablePermissionDenied(message: string): boolean {
  return message.includes("permission denied for table");
}
