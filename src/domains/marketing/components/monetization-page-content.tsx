import { getTranslations } from "next-intl/server";
import {
  Blocks,
  HandHeart,
  LayoutTemplate,
  Link2,
  ListTree,
  Megaphone,
  MessageCircle,
  Palette,
  Workflow,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { DonationCardsList } from "@/domains/marketing/components/donation-cards-list";
import { Button } from "@/shared/components/ui/button";
import { Link } from "@/shared/i18n/navigation";
import { getDonationCards, hasDonationCards } from "@/shared/lib/donation-card";
import { cn } from "@/shared/lib/utils";

const ADVERTISE_PLACEMENT_KEYS = ["home", "search", "businessPage"] as const;

const CUSTOM_EXAMPLE_KEYS = [
  "customComponent",
  "pageSection",
  "branding",
  "integration",
  "catalogField",
  "workflow",
] as const;

const CUSTOM_EXAMPLE_ICONS: Record<
  (typeof CUSTOM_EXAMPLE_KEYS)[number],
  LucideIcon
> = {
  customComponent: Blocks,
  pageSection: LayoutTemplate,
  branding: Palette,
  integration: Link2,
  catalogField: ListTree,
  workflow: Workflow,
};

const sectionIconClassName = cn(
  "flex size-10 shrink-0 items-center justify-center rounded-full",
  "bg-gradient-to-r from-[hsl(var(--logo-from))] to-[hsl(var(--logo-to))] text-white",
);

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
        <nav
          aria-label={tPage("title")}
          className="mx-auto mt-6 flex max-w-3xl flex-wrap items-center justify-center gap-2"
        >
          {(["support", "advertise", "custom"] as const).map((sectionId) => (
            <a
              key={sectionId}
              href={`#${sectionId}`}
              className="rounded-full border border-border/70 bg-background/80 px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              {tPage(`sectionNav.${sectionId}`)}
            </a>
          ))}
        </nav>
      </header>

      <div className="mx-auto grid max-w-5xl items-start gap-4 md:grid-cols-2 md:gap-6">
        <section
          id="support"
          className="scroll-mt-24 rounded-xl border bg-muted/30 p-6 md:p-8"
        >
          <div className="flex flex-col items-center text-center">
            <div className={sectionIconClassName} aria-hidden>
              <HandHeart className="size-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold tracking-tight">
              {tDonation("title")}
            </h2>
            <p className="mt-3 text-sm text-muted-foreground md:text-base">
              {tDonation("body")}
            </p>

            {showCards ? (
              <div className="mt-6 w-full">
                <DonationCardsList cards={donationCards} />
              </div>
            ) : null}

            {showCards ? (
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                {tDonation("disclaimer")}
              </p>
            ) : null}

            <div className="mt-6 flex w-full flex-col items-center gap-2">
              <Button
                variant={showCards ? "outline" : "gradient"}
                className="w-full sm:w-auto"
                asChild
              >
                <Link href="/help/contact" prefetch={false}>
                  <MessageCircle aria-hidden />
                  {tDonation("cta")}
                </Link>
              </Button>
              {!showCards ? (
                <p className="text-xs text-muted-foreground">
                  {tDonation("ctaHint")}
                </p>
              ) : null}
            </div>
          </div>
        </section>

        <section
          id="advertise"
          className="scroll-mt-24 rounded-xl border bg-muted/30 p-6 md:p-8"
        >
          <div className="flex flex-col items-center text-center">
            <div className={sectionIconClassName} aria-hidden>
              <Megaphone className="size-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold tracking-tight">
              {tAdvertise("title")}
            </h2>
            <p className="mt-3 text-sm font-medium text-foreground md:text-base">
              {tAdvertise("subtitle")}
            </p>
            <p className="mt-3 text-sm text-muted-foreground md:text-base">
              {tAdvertise("body")}
            </p>
            <ul className="mt-5 w-full space-y-3 text-left">
              {ADVERTISE_PLACEMENT_KEYS.map((key) => (
                <li
                  key={key}
                  className="rounded-lg border border-border/60 bg-background/80 p-4"
                >
                  <h3 className="text-sm font-semibold tracking-tight">
                    {tAdvertise(`placements.${key}.title`)}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {tAdvertise(`placements.${key}.description`)}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-muted-foreground">
              {tAdvertise("hint")}
            </p>
            <div className="mt-6 flex w-full flex-col items-center">
              <Button variant="gradient" className="w-full sm:w-auto" asChild>
                <Link href="/help/contact" prefetch={false}>
                  <MessageCircle aria-hidden />
                  {tAdvertise("cta")}
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </div>

      <section
        id="custom"
        className="mx-auto mt-6 max-w-5xl scroll-mt-24 rounded-xl border bg-muted/30 p-6 md:mt-8 md:p-8"
      >
        <div className="text-center">
          <div className={cn(sectionIconClassName, "mx-auto")} aria-hidden>
            <Blocks className="size-5" />
          </div>
          <h2 className="mt-4 text-lg font-semibold tracking-tight">
            {tCustom("title")}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-muted-foreground md:text-base">
            {tCustom("subtitle")}
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CUSTOM_EXAMPLE_KEYS.map((key) => {
            const Icon = CUSTOM_EXAMPLE_ICONS[key];
            return (
              <article
                key={key}
                className="rounded-xl border border-border/60 bg-background/80 p-4 text-left"
              >
                <div className={cn(sectionIconClassName, "mb-3 size-9")} aria-hidden>
                  <Icon className="size-4" />
                </div>
                <h3 className="text-sm font-semibold tracking-tight">
                  {tCustom(`examples.${key}.title`)}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {tCustom(`examples.${key}.description`)}
                </p>
              </article>
            );
          })}
        </div>

        <div className="mt-8 text-center">
          <p className="text-sm text-muted-foreground">{tCustom("note")}</p>
          <div className="mt-4">
            <Button variant="gradient" asChild>
              <Link href="/help/contact" prefetch={false}>
                <MessageCircle aria-hidden />
                {tCustom("cta")}
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
