import type { MetadataRoute } from "next";

import { listPublicCatalogPages } from "@/domains/business/server";
import { listExploreSitemapPaths } from "@/domains/marketing/server/explore-pages";
import { withLocalePrefix } from "@/shared/i18n/auth-paths";
import { routing } from "@/shared/i18n/routing";
import { getSiteUrl } from "@/shared/lib/site-url";

const STATIC_PATHS = [
  "/",
  "/about",
  "/pricing",
  "/help/faq",
  "/help/contact",
] as const;

const SITEMAP_PAGE_SIZE = 100;

function localizedUrl(locale: string, path: string): string {
  const base = getSiteUrl().replace(/\/$/, "");
  const localizedPath = withLocalePrefix(locale, path);
  return `${base}${localizedPath === "/" ? "" : localizedPath}`;
}

function staticEntries(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];
  for (const locale of routing.locales) {
    for (const path of STATIC_PATHS) {
      entries.push({
        url: localizedUrl(locale, path),
        changeFrequency: path === "/" ? "daily" : "weekly",
        priority: path === "/" ? 1 : 0.7,
      });
    }
  }
  return entries;
}

async function businessEntries(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];
  const seen = new Set<string>();

  let offset = 0;
  for (;;) {
    const page = await listPublicCatalogPages({
      kind: "businesses",
      limit: SITEMAP_PAGE_SIZE,
      offset,
    });
    if (page.businesses.length === 0) break;

    for (const business of page.businesses) {
      const path = `/business/${business.slug}`;
      for (const locale of routing.locales) {
        const url = localizedUrl(locale, path);
        if (seen.has(url)) continue;
        seen.add(url);
        entries.push({
          url,
          changeFrequency: "weekly",
          priority: 0.8,
        });
      }
    }

    if (page.businesses.length < SITEMAP_PAGE_SIZE) break;
    offset += SITEMAP_PAGE_SIZE;
  }

  return entries;
}

async function catalogItemEntries(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];
  const seen = new Set<string>();

  async function appendKind(
    kind: "services" | "products",
    segment: "services" | "products",
  ) {
    let offset = 0;
    for (;;) {
      const page = await listPublicCatalogPages({
        kind,
        limit: SITEMAP_PAGE_SIZE,
        offset,
      });
      const hits = kind === "services" ? page.services : page.products;
      if (hits.length === 0) break;

      for (const hit of hits) {
        const itemSlug =
          kind === "services"
            ? (hit as import("@/domains/business/schemas").CatalogSearchServiceHit)
                .service.slug
            : (hit as import("@/domains/business/schemas").CatalogSearchProductHit)
                .product.slug;
        if (!itemSlug) continue;

        const path = `/business/${hit.business.slug}/${segment}/${itemSlug}`;
        for (const locale of routing.locales) {
          const url = localizedUrl(locale, path);
          if (seen.has(url)) continue;
          seen.add(url);
          entries.push({
            url,
            changeFrequency: "weekly",
            priority: 0.75,
          });
        }
      }

      if (hits.length < SITEMAP_PAGE_SIZE) break;
      offset += SITEMAP_PAGE_SIZE;
    }
  }

  await appendKind("services", "services");
  await appendKind("products", "products");
  return entries;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [businesses, items, explorePaths] = await Promise.all([
    businessEntries(),
    catalogItemEntries(),
    listExploreSitemapPaths(),
  ]);

  const exploreEntries: MetadataRoute.Sitemap = [];
  for (const path of explorePaths) {
    for (const locale of routing.locales) {
      exploreEntries.push({
        url: localizedUrl(locale, path),
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }

  return [...staticEntries(), ...exploreEntries, ...businesses, ...items];
}
