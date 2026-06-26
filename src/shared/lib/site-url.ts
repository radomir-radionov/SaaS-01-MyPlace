/**
 * Base URL for canonical / Open Graph. Set NEXT_PUBLIC_SITE_URL in production.
 */
export function getSiteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  if (process.env.VERCEL_URL)
    return `https://${process.env.VERCEL_URL.replace(/\/$/, "")}`;
  return "http://localhost:3000";
}

/**
 * Site origin for per-request absolute URLs (metadata, robots.txt, sitemap).
 * In development, prefers the incoming Host so links match the audited URL
 * even when NEXT_PUBLIC_SITE_URL points at a different local port.
 */
export async function getMetadataSiteUrl(): Promise<string> {
  if (process.env.NODE_ENV !== "production") {
    try {
      const { headers } = await import("next/headers");
      const headerStore = await headers();
      const host =
        headerStore.get("x-forwarded-host") ?? headerStore.get("host");
      if (host) {
        const proto =
          headerStore.get("x-forwarded-proto") ??
          (host.includes("localhost") ? "http" : "https");
        return `${proto}://${host.split(",")[0].trim()}`.replace(/\/$/, "");
      }
    } catch {
      // Outside a request (build, scripts) — fall through to configured URL.
    }
  }

  return getSiteUrl();
}

/** Build an absolute page URL with a stable trailing slash on the site root. */
export function joinSitePath(siteUrl: string, pathname: string): string {
  const base = siteUrl.replace(/\/$/, "");
  if (!pathname || pathname === "/") {
    return `${base}/`;
  }
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${base}${path}`;
}
