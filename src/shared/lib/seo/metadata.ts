import type { Metadata } from "next";

import { getPathname } from "@/shared/i18n/navigation";
import { routing } from "@/shared/i18n/routing";
import { DEFAULT_OG_IMAGE_PATH } from "@/shared/lib/seo/constants";
import { getSiteUrl } from "@/shared/lib/site-url";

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

function resolveAbsoluteImageUrl(image: string | null | undefined): string | undefined {
  if (!image?.trim()) return undefined;
  const value = image.trim();
  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }
  const base = getSiteUrl().replace(/\/$/, "");
  return value.startsWith("/") ? `${base}${value}` : `${base}/${value}`;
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

export async function buildLocalizedMetadata({
  locale,
  href,
  title,
  description,
  ogImage,
  robots,
  openGraphType = "website",
}: BuildLocalizedMetadataInput): Promise<Metadata> {
  const path = await resolveLocalizedPath(locale, href);
  const imageUrl = resolveAbsoluteImageUrl(ogImage ?? DEFAULT_OG_IMAGE_PATH);

  return {
    title,
    description,
    robots,
    alternates: {
      canonical: path,
      languages: {
        en: await resolveLocalizedPath("en", href),
        ru: await resolveLocalizedPath("ru", href),
        "x-default": await resolveLocalizedPath(routing.defaultLocale, href),
      },
    },
    openGraph: {
      title,
      description,
      type: openGraphType,
      url: path,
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
