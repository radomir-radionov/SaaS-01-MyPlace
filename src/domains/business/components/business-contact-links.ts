import type { BusinessPublic } from "@/domains/business/schemas";
import { detectSocialBrand, type SocialBrand } from "@/domains/business/components/social-brand-icons";

export type BusinessContactLink = {
  href: string;
  label: string;
  brand: SocialBrand | null;
  kind: "instagram" | "telegram" | "twitter" | "website" | "phone" | "other";
};

export type BusinessContactLinkLabels = {
  instagram: string;
  telegram: string;
};

function isMapsOnlyUrl(url: string): boolean {
  const value = url.toLowerCase();
  return (
    value.includes("maps.google") ||
    value.includes("google.com/maps") ||
    value.includes("goo.gl/maps") ||
    value.includes("maps.app.goo.gl")
  );
}

function linkKind(
  href: string,
  brand: SocialBrand | null,
): BusinessContactLink["kind"] {
  if (href.startsWith("tel:")) return "phone";
  const value = `${href}`.toLowerCase();
  if (brand === "instagram") return "instagram";
  if (brand === "telegram") return "telegram";
  if (
    value.includes("twitter.com") ||
    value.includes("x.com") ||
    /\btwitter\b/.test(value)
  ) {
    return "twitter";
  }
  if (brand === "google" && !isMapsOnlyUrl(href)) return "website";
  if (href.startsWith("http")) return "website";
  return "other";
}

export function buildBusinessContactLinks(
  business: BusinessPublic,
  labels: BusinessContactLinkLabels,
): BusinessContactLink[] {
  const links: BusinessContactLink[] = [];

  if (business.instagram) {
    const href = business.instagram.startsWith("http")
      ? business.instagram
      : `https://instagram.com/${business.instagram.replace(/^@/, "")}`;
    links.push({
      href,
      label: labels.instagram,
      brand: "instagram",
      kind: "instagram",
    });
  }

  if (business.telegram) {
    const href = business.telegram.startsWith("http")
      ? business.telegram
      : `https://t.me/${business.telegram.replace(/^@/, "")}`;
    links.push({
      href,
      label: labels.telegram,
      brand: "telegram",
      kind: "telegram",
    });
  }

  for (const link of business.socialLinks ?? []) {
    if (isMapsOnlyUrl(link.url)) continue;
    const brand = detectSocialBrand(link.url, link.name);
    if (brand === "google" && isMapsOnlyUrl(link.url)) continue;
    links.push({
      href: link.url,
      label: link.name,
      brand,
      kind: linkKind(link.url, brand),
    });
  }

  if (business.phone) {
    links.push({
      href: `tel:${business.phone}`,
      label: business.phone,
      brand: null,
      kind: "phone",
    });
  }

  return links;
}
