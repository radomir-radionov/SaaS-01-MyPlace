import type {Metadata} from "next";
import {redirect} from "next/navigation";
import {PricingPageContent} from "@/domains/marketing/components/pricing-page-content";
import {readRoleFromUserMetadata} from "@/domains/auth/read-role-from-user-metadata";
import {getSessionUser} from "@/domains/auth/server/get-session-user";
import {getOrCreateUserProfile} from "@/domains/auth/server/user-profile";
import {canAccessPricing} from "@/domains/auth/user-role";
import {toPublicUser} from "@/domains/auth/server/public-user";
import {getPathname} from "@/shared/i18n/navigation";
import {getTranslations, setRequestLocale} from "next-intl/server";
import {buildLocalizedMetadata} from "@/shared/lib/seo/metadata";

export const dynamic = "force-dynamic";

type PageProps = Readonly<{
  params: Promise<{locale: string}>;
}>;

export async function generateMetadata({params}: PageProps): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "pricing"});

  return buildLocalizedMetadata({
    locale,
    href: "/pricing",
    title: t("title"),
    description: t("subtitle"),
  });
}

export default async function PricingPage({params}: PageProps) {
  const {locale} = await params;
  setRequestLocale(locale);

  const authUser = await getSessionUser();
  if (authUser) {
    const fallbackRole =
      readRoleFromUserMetadata(authUser.user_metadata) ?? "client";
    const profile = await getOrCreateUserProfile(authUser.id, fallbackRole);
    const publicUser = toPublicUser(authUser, profile);
    if (!canAccessPricing(publicUser)) {
      redirect(await getPathname({locale, href: "/"}));
    }
  }

  return <PricingPageContent locale={locale} />;
}
