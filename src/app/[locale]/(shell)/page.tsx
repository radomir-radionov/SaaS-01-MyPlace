import type {Metadata} from "next";
import {Suspense} from "react";
import {getTranslations, setRequestLocale} from "next-intl/server";
import {HomeCatalogPrefetchedShell} from "@/domains/marketing/components/home-catalog-prefetched-shell";
import {HomeCatalogStreamFallback} from "@/domains/marketing/components/home-catalog-stream-fallback";
import {parseHomeCatalogPrefetchParams} from "@/domains/marketing/server/home-catalog-prefetch";
import {JsonLd} from "@/shared/lib/seo/json-ld";
import {buildHomeWebSiteJsonLd} from "@/shared/lib/seo/home-json-ld";
import {buildLocalizedMetadata} from "@/shared/lib/seo/metadata";

/** Keep in sync with `PUBLIC_HOME_REVALIDATE_SECONDS` in public-catalog.ts */
export const revalidate = 300;

type SearchParams = Record<string, string | string[] | undefined>;

type Props = Readonly<{
  params: Promise<{locale: string}>;
  searchParams: Promise<SearchParams>;
}>;

function hasFilterSearchParams(searchParams: SearchParams): boolean {
  const keys = ["q", "category", "location"] as const;
  for (const key of keys) {
    const value = searchParams[key];
    if (Array.isArray(value) ? value.length > 0 : Boolean(value)) {
      return true;
    }
  }
  const kind = searchParams.kind;
  if (typeof kind === "string" && kind !== "businesses") return true;
  const sort = searchParams.sort;
  if (typeof sort === "string" && sort !== "newest") return true;
  return false;
}

export async function generateMetadata({params, searchParams}: Props): Promise<Metadata> {
  const {locale} = await params;
  const resolvedSearchParams = await searchParams;
  const t = await getTranslations({locale, namespace: "home"});
  const filtered = hasFilterSearchParams(resolvedSearchParams);

  return buildLocalizedMetadata({
    locale,
    href: "/",
    title: t("metaTitle"),
    description: t("metaDescription"),
    robots: filtered ? {index: false, follow: true} : undefined,
  });
}

export default async function HomePage({params, searchParams}: Props) {
  const {locale} = await params;
  const resolvedSearchParams = await searchParams;
  setRequestLocale(locale);
  const streamFallbackKind =
    parseHomeCatalogPrefetchParams(resolvedSearchParams)?.kind ?? "businesses";

  return (
    <>
      <JsonLd data={buildHomeWebSiteJsonLd(locale)} />
      <Suspense fallback={<HomeCatalogStreamFallback kind={streamFallbackKind} />}>
        <HomeCatalogPrefetchedShell searchParams={searchParams} />
      </Suspense>
    </>
  );
}
