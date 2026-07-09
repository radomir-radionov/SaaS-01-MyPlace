import { getSiteUrl } from "@/shared/lib/site-url";

function readSiteOrigin(): string | null {
  try {
    return new URL(getSiteUrl()).origin;
  } catch {
    return null;
  }
}

function readRequestOrigin(request: Request): string | null {
  try {
    return new URL(request.url).origin;
  } catch {
    return null;
  }
}

function matchesAllowedOrigin(candidate: string, allowed: Set<string>): boolean {
  return allowed.has(candidate);
}

/** Reject cross-site POST abuse when Origin/Referer are present. */
export function assertSameSiteOrigin(request: Request): boolean {
  if (process.env.NODE_ENV === "test" || process.env.NODE_ENV === "development") {
    return true;
  }

  const siteOrigin = readSiteOrigin();
  if (!siteOrigin) {
    return true;
  }

  const allowed = new Set(
    [siteOrigin, readRequestOrigin(request)].filter(
      (value): value is string => Boolean(value),
    ),
  );

  const origin = request.headers.get("origin")?.trim();
  if (origin) {
    return matchesAllowedOrigin(origin, allowed);
  }

  const referer = request.headers.get("referer")?.trim();
  if (referer) {
    try {
      return matchesAllowedOrigin(new URL(referer).origin, allowed);
    } catch {
      return false;
    }
  }

  return false;
}
