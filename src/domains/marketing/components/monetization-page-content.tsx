import { getTranslations } from "next-intl/server";

import { MonetizationSections } from "@/domains/marketing/components/monetization-sections";
import { getDonationCards, hasDonationCards } from "@/domains/marketing/lib/donation-card";

const CUSTOM_EXAMPLE_KEYS = [
  "customComponent",
  "pageSection",
  "branding",
  "integration",
  "catalogField",
  "workflow",
] as const;

type MonetizationPageContentProps = Readonly<{
  locale: string;
}>;

export async function MonetizationPageContent({ locale }: MonetizationPageContentProps) {
  const [tPage, tDonation, tCustom] = await Promise.all([
    getTranslations({ locale, namespace: "monetization" }),
    getTranslations({ locale, namespace: "donation" }),
    getTranslations({ locale, namespace: "custom" }),
  ]);
  const donationCards = getDonationCards();
  const showCards = hasDonationCards();

  return (
    <div className="w-full">
      <header className="mb-8 text-center md:mb-10">
        <h1 className="text-2xl font-bold tracking-tight md:text-4xl">
          {tPage("title")}
        </h1>
        <p className="mx-auto mt-3 max-w-3xl text-base text-muted-foreground md:text-lg">
          {tPage("subtitle")}
        </p>
      </header>

      <MonetizationSections
        pageTitle={tPage("title")}
        sectionLabels={{
          support: tPage("sectionNav.support"),
          custom: tPage("sectionNav.custom"),
        }}
        donation={{
          title: tDonation("title"),
          body: tDonation("body"),
          disclaimer: tDonation("disclaimer"),
          cta: tDonation("cta"),
          ctaHint: tDonation("ctaHint"),
        }}
        custom={{
          title: tCustom("title"),
          subtitle: tCustom("subtitle"),
          note: tCustom("note"),
          cta: tCustom("cta"),
          examples: CUSTOM_EXAMPLE_KEYS.map((key) => ({
            title: tCustom(`examples.${key}.title`),
            description: tCustom(`examples.${key}.description`),
          })),
        }}
        donationCards={donationCards}
        showCards={showCards}
      />
    </div>
  );
}
