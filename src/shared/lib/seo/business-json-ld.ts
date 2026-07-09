import type {
  BusinessPublic,
  Product,
  ReviewPublic,
  Service,
} from "@/domains/business/schemas";
import { buildCatalogItemDeepLinkHref } from "@/domains/business/lib/catalog-item-deep-link";
import { parseBusinessPostalAddress } from "@/domains/business/lib/catalog-location";
import { getSiteUrl } from "@/shared/lib/site-url";
import { withLocalePrefix } from "@/shared/i18n/auth-paths";

type ReviewStats = Readonly<{
  averageRating: number | null;
  totalCount: number;
}>;

function absoluteUrl(path: string): string {
  const base = getSiteUrl().replace(/\/$/, "");
  return path.startsWith("http") ? path : `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

function businessPagePath(slug: string, locale: string): string {
  return withLocalePrefix(locale, `/business/${slug}`);
}

function localizedCatalogItemUrl(href: string, locale: string): string {
  return absoluteUrl(withLocalePrefix(locale, href));
}

function buildAggregateRating(stats: ReviewStats) {
  if (
    stats.totalCount <= 0 ||
    stats.averageRating == null ||
    !Number.isFinite(stats.averageRating)
  ) {
    return undefined;
  }
  return {
    "@type": "AggregateRating",
    ratingValue: Number(stats.averageRating.toFixed(1)),
    reviewCount: stats.totalCount,
    bestRating: 5,
    worstRating: 1,
  };
}

function collectSameAs(business: BusinessPublic): string[] {
  const links: string[] = [];
  if (business.instagram?.trim()) links.push(business.instagram.trim());
  if (business.telegram?.trim()) links.push(business.telegram.trim());
  for (const link of business.socialLinks ?? []) {
    if (link.url?.trim()) links.push(link.url.trim());
  }
  return [...new Set(links)];
}

function primaryImage(business: BusinessPublic): string | undefined {
  const image = business.banner ?? business.logo;
  return image?.trim() ? absoluteUrl(image.trim()) : undefined;
}

export function buildLocalBusinessJsonLd(
  business: BusinessPublic,
  stats: ReviewStats,
  locale: string,
): Record<string, unknown> {
  const url = absoluteUrl(businessPagePath(business.slug, locale));
  const image = primaryImage(business);
  const aggregateRating = buildAggregateRating(stats);
  const sameAs = collectSameAs(business);
  const postal = parseBusinessPostalAddress(business.address);

  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: business.name,
    description: business.description,
    url,
    ...(image ? { image } : {}),
    address: {
      "@type": "PostalAddress",
      ...(postal.streetAddress ? { streetAddress: postal.streetAddress } : {}),
      ...(postal.addressLocality
        ? { addressLocality: postal.addressLocality }
        : {}),
      ...(postal.addressCountry ? { addressCountry: postal.addressCountry } : {}),
      ...(!postal.streetAddress &&
      !postal.addressLocality &&
      !postal.addressCountry
        ? { streetAddress: business.address }
        : {}),
    },
    telephone: business.phone,
    ...(business.category ? { category: business.category } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    ...(aggregateRating ? { aggregateRating } : {}),
  };
}

export function buildCatalogItemListJsonLd(
  business: BusinessPublic,
  services: readonly Service[],
  products: readonly Product[],
  locale: string,
): Record<string, unknown> {
    const activeServices = services.filter((item) => item.status === "active");
    const activeProducts = products.filter((item) => item.status === "active");
  const items = [
    ...activeServices.map((service) => ({
      "@type": "ListItem",
      position: 0,
      name: service.name,
      url: localizedCatalogItemUrl(
        buildCatalogItemDeepLinkHref(business.slug, {
          kind: "service",
          item: service,
        }),
        locale,
      ),
    })),
    ...activeProducts.map((product) => ({
      "@type": "ListItem",
      position: 0,
      name: product.name,
      url: localizedCatalogItemUrl(
        buildCatalogItemDeepLinkHref(business.slug, {
          kind: "product",
          item: product,
        }),
        locale,
      ),
    })),
  ].map((entry, index) => ({ ...entry, position: index + 1 }));

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${business.name} catalogue`,
    numberOfItems: items.length,
    itemListElement: items,
  };
}

export function buildBusinessPageJsonLd(
  business: BusinessPublic,
  stats: ReviewStats,
  services: readonly Service[],
  products: readonly Product[],
  locale: string,
): Record<string, unknown>[] {
  const graphs: Record<string, unknown>[] = [
    buildLocalBusinessJsonLd(business, stats, locale),
  ];
    if (services.some((s) => s.status === "active") || products.some((p) => p.status === "active")) {
    graphs.push(
      buildCatalogItemListJsonLd(business, services, products, locale),
    );
  }
  return graphs;
}

export function buildReviewsPageJsonLd(
  business: BusinessPublic,
  stats: ReviewStats,
  reviews: readonly ReviewPublic[],
  locale: string,
): Record<string, unknown>[] {
  const businessUrl = absoluteUrl(businessPagePath(business.slug, locale));
  const aggregateRating = buildAggregateRating(stats);

  const graphs: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      name: business.name,
      url: businessUrl,
      ...(aggregateRating ? { aggregateRating } : {}),
    },
  ];

  for (const review of reviews.slice(0, 10)) {
    graphs.push({
      "@context": "https://schema.org",
      "@type": "Review",
      itemReviewed: {
        "@type": "LocalBusiness",
        name: business.name,
        url: businessUrl,
      },
      reviewRating: {
        "@type": "Rating",
        ratingValue: review.rating,
        bestRating: 5,
        worstRating: 1,
      },
      author: {
        "@type": "Person",
        name: review.authorName?.trim() || "Anonymous",
      },
      reviewBody: review.comment,
      datePublished: review.createdAt.toISOString(),
    });
  }

  return graphs;
}

export function buildServiceJsonLd(
  business: BusinessPublic,
  service: Service,
  locale: string,
): Record<string, unknown> {
  const businessUrl = absoluteUrl(businessPagePath(business.slug, locale));
  const serviceHref = buildCatalogItemDeepLinkHref(business.slug, {
    kind: "service",
    item: service,
  });
  const serviceUrl = localizedCatalogItemUrl(serviceHref, locale);
  const image = service.image ?? service.images[0];
  const aggregateRating =
    service.reviewCount > 0 && service.averageRating != null
      ? {
          "@type": "AggregateRating",
          ratingValue: Number(service.averageRating.toFixed(1)),
          reviewCount: service.reviewCount,
          bestRating: 5,
          worstRating: 1,
        }
      : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    description: service.description,
    url: serviceUrl,
    provider: {
      "@type": "LocalBusiness",
      name: business.name,
      url: businessUrl,
    },
    ...(image ? { image: absoluteUrl(image) } : {}),
    offers: {
      "@type": "Offer",
      price: service.price,
      priceCurrency: service.currency,
      url: serviceUrl,
      availability: "https://schema.org/InStock",
    },
    ...(aggregateRating ? { aggregateRating } : {}),
  };
}

export function buildProductJsonLd(
  business: BusinessPublic,
  product: Product,
  locale: string,
): Record<string, unknown> {
  const businessUrl = absoluteUrl(businessPagePath(business.slug, locale));
  const productHref = buildCatalogItemDeepLinkHref(business.slug, {
    kind: "product",
    item: product,
  });
  const productUrl = localizedCatalogItemUrl(productHref, locale);
  const image = product.image ?? product.images[0];
  const aggregateRating =
    product.reviewCount > 0 && product.averageRating != null
      ? {
          "@type": "AggregateRating",
          ratingValue: Number(product.averageRating.toFixed(1)),
          reviewCount: product.reviewCount,
          bestRating: 5,
          worstRating: 1,
        }
      : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    url: productUrl,
    brand: {
      "@type": "Organization",
      name: business.name,
    },
    ...(image ? { image: absoluteUrl(image) } : {}),
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: product.currency,
      url: productUrl,
      availability: "https://schema.org/InStock",
      seller: {
        "@type": "Organization",
        name: business.name,
        url: businessUrl,
      },
    },
    ...(aggregateRating ? { aggregateRating } : {}),
  };
}
