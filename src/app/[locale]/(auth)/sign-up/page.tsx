import type { Metadata } from "next";
import { SignUpFormClient } from "@/domains/auth/components/sign-up-form-client";
import {
  nextParamToAppHref,
  sanitizeNextPath,
} from "@/shared/i18n/auth-paths";
import { createFormTimingToken } from "@/shared/lib/abuse/form-timing";

type SearchParams = Record<string, string | string[] | undefined>;

type Props = Readonly<{
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams>;
}>;

export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

function firstSearchParam(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function nextHrefFromSearchParams(searchParams: SearchParams, locale: string) {
  const rawNext = firstSearchParam(searchParams.next);
  const safeNext = rawNext ? sanitizeNextPath(rawNext, locale) : null;
  return safeNext ? nextParamToAppHref(safeNext) : "/";
}

export default async function SignUpPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const resolvedSearchParams = await searchParams;
  const formToken = createFormTimingToken();

  return (
    <SignUpFormClient
      nextHref={nextHrefFromSearchParams(resolvedSearchParams, locale)}
      formToken={formToken}
    />
  );
}
