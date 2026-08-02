import type {
  BusinessPublic,
  Product,
  Service,
} from "@/domains/business/schemas";
import { buildCatalogItemDeepLinkHref } from "@/domains/business/lib/catalog-item-deep-link";
import { parseBusinessPostalAddress } from "@/domains/business/lib/catalog-location";
import { getSiteUrl } from "@/shared/lib/site-url";
import { withLocalePrefix } from "@/shared/i18n/auth-paths";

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
  locale: string,
): Record<string, unknown> {
  const url = absoluteUrl(businessPagePath(business.slug, locale));
  const image = primaryImage(business);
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
  services: readonly Service[],
  products: readonly Product[],
  locale: string,
): Record<string, unknown>[] {
  const graphs: Record<string, unknown>[] = [
    buildLocalBusinessJsonLd(business, locale),
  ];
  if (services.some((s) => s.status === "active") || products.some((p) => p.status === "active")) {
    graphs.push(
      buildCatalogItemListJsonLd(business, services, products, locale),
    );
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
  };
}
