import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SignInFormClient } from "@/domains/auth/components/sign-in-form-client";
import {
  nextParamToAppHref,
  sanitizeNextPath,
} from "@/shared/i18n/auth-paths";
import { buildPrivateShellMetadata } from "@/shared/lib/seo/private-page-metadata";

type SearchParams = Record<string, string | string[] | undefined>;

type Props = Readonly<{
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams>;
}>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });

  return buildPrivateShellMetadata({
    locale,
    href: "/sign-in",
    title: t("metaSignInTitle"),
    description: t("metaSignInDescription"),
  });
}

function firstSearchParam(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function nextHrefFromSearchParams(searchParams: SearchParams, locale: string) {
  const rawNext = firstSearchParam(searchParams.next);
  const safeNext = rawNext ? sanitizeNextPath(rawNext, locale) : null;
  return safeNext ? nextParamToAppHref(safeNext) : "/";
}

export default async function SignInPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const resolvedSearchParams = await searchParams;

  return (
    <SignInFormClient
      authError={firstSearchParam(resolvedSearchParams.error) === "auth"}
      nextHref={nextHrefFromSearchParams(resolvedSearchParams, locale)}
    />
  );
}
