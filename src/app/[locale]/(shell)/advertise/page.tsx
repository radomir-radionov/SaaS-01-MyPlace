import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";

import { withLocalePrefix } from "@/shared/i18n/auth-paths";
import { buildPrivateShellMetadata } from "@/shared/lib/seo/private-page-metadata";

export const dynamic = "force-static";

type Props = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  return buildPrivateShellMetadata({
    locale,
    href: "/advertise",
    title: "Support & custom — MyPlace",
    description: "Advertising is no longer offered. Support MyPlace or order custom features.",
  });
}

/** Legacy URL — advertising removed; send visitors to monetization. */
export default async function AdvertiseRedirectPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  redirect(withLocalePrefix(locale, "/monetization"));
}
