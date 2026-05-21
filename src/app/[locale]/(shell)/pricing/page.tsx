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
import {routing} from "@/shared/i18n/routing";

export const dynamic = "force-dynamic";

type PageProps = Readonly<{
  params: Promise<{locale: string}>;
}>;

export async function generateMetadata({params}: PageProps): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "pricing"});
  const path = await getPathname({locale, href: "/pricing"});

  return {
    title: t("title"),
    description: t("subtitle"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({locale: "en", href: "/pricing"}),
        ru: await getPathname({locale: "ru", href: "/pricing"}),
        "x-default": await getPathname({
          locale: routing.defaultLocale,
          href: "/pricing",
        }),
      },
    },
  };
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
