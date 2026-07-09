import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { PricingAccessGuard } from "@/domains/marketing/components/pricing-access-guard";
import { Link } from "@/shared/i18n/navigation";
import { Button } from "@/shared/components/ui/button";
import { buildLocalizedMetadata } from "@/shared/lib/seo/metadata";

export const dynamic = "force-static";

type PageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pricing" });

  return buildLocalizedMetadata({
    locale,
    href: "/pricing",
    title: t("title"),
    description: t("subtitle"),
  });
}

export default async function PricingPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "pricing" });
  const tMonetization = await getTranslations({
    locale,
    namespace: "monetization",
  });

  return (
    <PricingAccessGuard>
      <div className="w-full py-8 md:py-10">
        <header className="mb-8 text-center md:mb-10">
          <h1 className="text-2xl font-bold tracking-tight md:text-4xl">
            {t("title")}
          </h1>
          <p className="mx-auto mt-3 max-w-3xl text-base text-muted-foreground md:text-lg">
            {t("subtitle")}
          </p>
        </header>
        <div className="mx-auto flex max-w-xl flex-col items-center gap-4 text-center">
          <p className="text-sm text-muted-foreground md:text-base">
            {tMonetization("subtitle")}
          </p>
          <Button asChild>
            <Link href="/monetization">{tMonetization("title")}</Link>
          </Button>
        </div>
      </div>
    </PricingAccessGuard>
  );
}
