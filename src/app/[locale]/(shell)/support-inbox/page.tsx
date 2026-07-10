import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";

import { SupportInboxPageClient } from "@/domains/marketing/components/support-inbox-page-client";
import { buildPrivateShellMetadata } from "@/shared/lib/seo/private-page-metadata";

export const dynamic = "force-dynamic";

type Props = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  return buildPrivateShellMetadata({
    locale,
    href: "/support-inbox",
    title: "Support inbox — MyPlace",
    description: "Platform admin inbox for contact and report messages.",
  });
}

export default async function SupportInboxPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SupportInboxPageClient />;
}
