import type {Metadata} from "next";
import {getTranslations, setRequestLocale} from "next-intl/server";
import {getPathname} from "@/shared/i18n/navigation";
import {routing} from "@/shared/i18n/routing";
import {ShellHomePage} from "@/domains/marketing/components/shell-home-page";
import {JsonLd} from "@/shared/lib/seo/json-ld";
import {buildHomeWebSiteJsonLd} from "@/shared/lib/seo/home-json-ld";

export const dynamic = "force-dynamic";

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
  const path = await getPathname({locale, href: "/"});
  const filtered = hasFilterSearchParams(resolvedSearchParams);

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    robots: filtered ? {index: false, follow: true} : undefined,
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({locale: "en", href: "/"}),
        ru: await getPathname({locale: "ru", href: "/"}),
        "x-default": await getPathname({locale: routing.defaultLocale, href: "/"}),
      },
    },
  };
}

export default async function HomePage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  return (
    <>
      <JsonLd data={buildHomeWebSiteJsonLd(locale)} />
      <ShellHomePage />
    </>
  );
}
