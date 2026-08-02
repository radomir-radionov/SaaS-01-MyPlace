import { belarusPhoneToTelHref } from "@/domains/business/lib/belarus-phone-format";
import type { BusinessPublic } from "@/domains/business/schemas";
import { isOwnerPlaceholderBusinessEmail } from "@/domains/business/lib/business-contact-email";
import { isPortfolioSocialLink } from "@/domains/business/lib/portfolio-gallery";
import { detectSocialBrand, type SocialBrand } from "@/domains/business/components/social-brand-icons";

export type BusinessContactLink = {
  href: string;
  label: string;
  brand: SocialBrand | null;
  kind: "instagram" | "telegram" | "twitter" | "website" | "phone" | "email" | "other";
};

export type BusinessContactLinkLabels = {
  instagram: string;
  telegram: string;
  email: string;
  phone: string;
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
  if (href.startsWith("mailto:")) return "email";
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
    if (isPortfolioSocialLink(link.name)) continue;
    if (isMapsOnlyUrl(link.url)) continue;
    const brand = detectSocialBrand(link.url, link.name);
    if (brand === "google" && isMapsOnlyUrl(link.url)) continue;
    const kind = linkKind(link.url, brand);
    links.push({
      href: link.url,
      label: kind === "phone" ? labels.phone : link.name,
      brand,
      kind,
    });
  }

  const email = business.email?.trim();
  if (email && !isOwnerPlaceholderBusinessEmail(email)) {
    links.push({
      href: `mailto:${email}`,
      label: labels.email,
      brand: null,
      kind: "email",
    });
  }

  if (business.phone) {
    const tel = belarusPhoneToTelHref(business.phone);
    links.push({
      href: `tel:${tel}`,
      label: labels.phone,
      brand: null,
      kind: "phone",
    });
  }

  return links;
}
