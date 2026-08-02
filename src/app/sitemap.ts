import type { MetadataRoute } from "next";

import { isCatalogSearchBusinessIndexable } from "@/domains/business/lib/business-seo-indexable";
import { listPublicCatalogPages } from "@/domains/business/server";
import { listExploreSitemapPaths } from "@/domains/marketing/server/explore-pages";
import { withLocalePrefix } from "@/shared/i18n/auth-paths";
import { routing } from "@/shared/i18n/routing";
import { getMetadataSiteUrl, joinSitePath } from "@/shared/lib/site-url";

const STATIC_PATHS = [
  "/",
  "/about",
  "/monetization",
  "/help/faq",
  "/help/contact",
  "/privacy",
  "/terms",
] as const;

const SITEMAP_PAGE_SIZE = 100;

function localizedUrl(
  siteUrl: string,
  locale: string,
  path: string,
): string {
  const localizedPath = withLocalePrefix(locale, path);
  return joinSitePath(siteUrl, localizedPath);
}

function staticEntries(siteUrl: string): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];
  for (const locale of routing.locales) {
    for (const path of STATIC_PATHS) {
      entries.push({
        url: localizedUrl(siteUrl, locale, path),
        changeFrequency: path === "/" ? "daily" : "weekly",
        priority: path === "/" ? 1 : 0.7,
      });
    }
  }
  return entries;
}

async function listIndexableBusinessSlugs(): Promise<ReadonlySet<string>> {
  const slugs = new Set<string>();
  let offset = 0;
  try {
    for (;;) {
      const page = await listPublicCatalogPages({
        kind: "businesses",
        limit: SITEMAP_PAGE_SIZE,
        offset,
      });
      if (page.businesses.length === 0) break;

      for (const business of page.businesses) {
        if (isCatalogSearchBusinessIndexable(business)) {
          slugs.add(business.slug);
        }
      }

      if (page.businesses.length < SITEMAP_PAGE_SIZE) break;
      offset += SITEMAP_PAGE_SIZE;
    }
  } catch (error) {
    console.warn("Sitemap catalog business entries unavailable", error);
  }
  return slugs;
}

function businessPathEntries(
  siteUrl: string,
  slugs: ReadonlySet<string>,
  pathForSlug: (slug: string) => string,
  priority: number,
): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];
  for (const slug of slugs) {
    const path = pathForSlug(slug);
    for (const locale of routing.locales) {
      entries.push({
        url: localizedUrl(siteUrl, locale, path),
        changeFrequency: "weekly",
        priority,
      });
    }
  }
  return entries;
}

async function catalogItemEntries(
  siteUrl: string,
  indexableSlugs: ReadonlySet<string>,
): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];
  const seen = new Set<string>();

  async function appendKind(
    kind: "services" | "products",
    segment: "services" | "products",
  ) {
    let offset = 0;
    try {
      for (;;) {
        const page = await listPublicCatalogPages({
          kind,
          limit: SITEMAP_PAGE_SIZE,
          offset,
        });
        const hits = kind === "services" ? page.services : page.products;
        if (hits.length === 0) break;

        for (const hit of hits) {
          if (!indexableSlugs.has(hit.business.slug)) continue;
          const itemSlug =
            kind === "services"
              ? (
                  hit as import("@/domains/business/schemas").CatalogSearchServiceHit
                ).service.slug
              : (
                  hit as import("@/domains/business/schemas").CatalogSearchProductHit
                ).product.slug;
          if (!itemSlug) continue;

          const path = `/business/${hit.business.slug}/${segment}/${itemSlug}`;
          for (const locale of routing.locales) {
            const url = localizedUrl(siteUrl, locale, path);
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
    } catch (error) {
      console.warn(`Sitemap ${kind} entries unavailable`, error);
    }
  }

  await appendKind("services", "services");
  await appendKind("products", "products");
  return entries;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = await getMetadataSiteUrl();
  const indexableSlugs = await listIndexableBusinessSlugs();
  const [items, explorePaths] = await Promise.all([
    catalogItemEntries(siteUrl, indexableSlugs),
    listExploreSitemapPaths().catch((error) => {
      console.warn("Sitemap explore entries unavailable", error);
      return [];
    }),
  ]);

  const businesses = businessPathEntries(
    siteUrl,
    indexableSlugs,
    (slug) => `/business/${slug}`,
    0.8,
  );

  const exploreEntries: MetadataRoute.Sitemap = [];
  for (const path of explorePaths) {
    for (const locale of routing.locales) {
      exploreEntries.push({
        url: localizedUrl(siteUrl, locale, path),
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }

  return [
    ...staticEntries(siteUrl),
    ...exploreEntries,
    ...businesses,
    ...items,
  ];
}
