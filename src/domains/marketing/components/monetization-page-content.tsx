import { getTranslations } from "next-intl/server";

import { MonetizationSections } from "@/domains/marketing/components/monetization-sections";
import { getDonationCards, hasDonationCards } from "@/shared/lib/donation-card";

const ADVERTISE_PLACEMENT_KEYS = ["home", "search", "businessPage"] as const;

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
  const [tPage, tDonation, tAdvertise, tCustom] = await Promise.all([
    getTranslations({ locale, namespace: "monetization" }),
    getTranslations({ locale, namespace: "donation" }),
    getTranslations({ locale, namespace: "advertise" }),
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
          advertise: tPage("sectionNav.advertise"),
          custom: tPage("sectionNav.custom"),
        }}
        donation={{
          title: tDonation("title"),
          body: tDonation("body"),
          disclaimer: tDonation("disclaimer"),
          cta: tDonation("cta"),
          ctaHint: tDonation("ctaHint"),
        }}
        advertise={{
          title: tAdvertise("title"),
          subtitle: tAdvertise("subtitle"),
          body: tAdvertise("body"),
          hint: tAdvertise("hint"),
          cta: tAdvertise("cta"),
          placements: ADVERTISE_PLACEMENT_KEYS.map((key) => ({
            title: tAdvertise(`placements.${key}.title`),
            description: tAdvertise(`placements.${key}.description`),
          })),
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
