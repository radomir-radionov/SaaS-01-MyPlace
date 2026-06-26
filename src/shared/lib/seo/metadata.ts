import type { Metadata } from "next";

import { getPathname } from "@/shared/i18n/navigation";
import { routing } from "@/shared/i18n/routing";
import { DEFAULT_OG_IMAGE_PATH } from "@/shared/lib/seo/constants";
import { getMetadataSiteUrl, joinSitePath } from "@/shared/lib/site-url";

type LocalizedHref =
  | string
  | {
      pathname: string;
      params?: Record<string, string>;
    };

type BuildLocalizedMetadataInput = Readonly<{
  locale: string;
  href: LocalizedHref;
  title: string;
  description: string;
  ogImage?: string | null;
  robots?: Metadata["robots"];
  openGraphType?: "website" | "article";
}>;

function resolveAbsoluteImageUrl(
  siteUrl: string,
  image: string | null | undefined,
): string | undefined {
  if (!image?.trim()) return undefined;
  const value = image.trim();
  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }
  return joinSitePath(siteUrl, value);
}

async function resolveLocalizedPath(
  locale: string,
  href: LocalizedHref,
): Promise<string> {
  if (typeof href === "string") {
    return getPathname({ locale, href });
  }
  const path = href.pathname.replace(
    /\[(\w+)\]/g,
    (_, key: string) => href.params?.[key] ?? "",
  );
  return getPathname({ locale, href: path });
}

function shouldIncludeHreflang(robots: Metadata["robots"] | undefined): boolean {
  if (!robots) return true;
  if (typeof robots === "string") {
    return !robots.toLowerCase().includes("noindex");
  }
  return robots.index !== false;
}

export async function buildLocalizedMetadata({
  locale,
  href,
  title,
  description,
  ogImage,
  robots,
  openGraphType = "website",
}: BuildLocalizedMetadataInput): Promise<Metadata> {
  const siteUrl = await getMetadataSiteUrl();
  const path = await resolveLocalizedPath(locale, href);
  const canonical = joinSitePath(siteUrl, path);
  const imageUrl = resolveAbsoluteImageUrl(siteUrl, ogImage ?? DEFAULT_OG_IMAGE_PATH);
  const includeHreflang = shouldIncludeHreflang(robots);

  const languages = includeHreflang
    ? {
        en: joinSitePath(siteUrl, await resolveLocalizedPath("en", href)),
        ru: joinSitePath(siteUrl, await resolveLocalizedPath("ru", href)),
        "x-default": joinSitePath(
          siteUrl,
          await resolveLocalizedPath(routing.defaultLocale, href),
        ),
      }
    : undefined;

  return {
    title,
    description,
    robots,
    alternates: {
      canonical,
      ...(languages ? { languages } : {}),
    },
    openGraph: {
      title,
      description,
      type: openGraphType,
      url: canonical,
      ...(imageUrl ? { images: [{ url: imageUrl }] } : {}),
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title,
      description,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
  };
}
