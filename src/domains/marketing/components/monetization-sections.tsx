"use client";

import { useCallback, useSyncExternalStore } from "react";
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
import type { DonationCard } from "@/shared/lib/donation-card";
import { cn } from "@/shared/lib/utils";

const SECTION_IDS = ["support", "advertise", "custom"] as const;
type MonetizationSectionId = (typeof SECTION_IDS)[number];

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

function parseSectionFromHash(hash: string): MonetizationSectionId | null {
  const id = hash.replace(/^#/, "");
  return SECTION_IDS.includes(id as MonetizationSectionId)
    ? (id as MonetizationSectionId)
    : null;
}

export type MonetizationSectionsProps = Readonly<{
  pageTitle: string;
  sectionLabels: Record<MonetizationSectionId, string>;
  donation: {
    title: string;
    body: string;
    disclaimer: string;
    cta: string;
    ctaHint: string;
  };
  advertise: {
    title: string;
    subtitle: string;
    body: string;
    hint: string;
    cta: string;
    placements: ReadonlyArray<{ title: string; description: string }>;
  };
  custom: {
    title: string;
    subtitle: string;
    note: string;
    cta: string;
    examples: ReadonlyArray<{ title: string; description: string }>;
  };
  donationCards: readonly DonationCard[];
  showCards: boolean;
}>;

function subscribeToHash(onStoreChange: () => void) {
  window.addEventListener("hashchange", onStoreChange);
  return () => window.removeEventListener("hashchange", onStoreChange);
}

function getHashSection(): MonetizationSectionId {
  return parseSectionFromHash(window.location.hash) ?? "support";
}

export function MonetizationSections({
  pageTitle,
  sectionLabels,
  donation,
  advertise,
  custom,
  donationCards,
  showCards,
}: MonetizationSectionsProps) {
  const activeSection = useSyncExternalStore(
    subscribeToHash,
    getHashSection,
    () => "support" as MonetizationSectionId,
  );

  const selectSection = useCallback((sectionId: MonetizationSectionId) => {
    const nextHash = `#${sectionId}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, "", nextHash);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }
  }, []);

  return (
    <div className="w-full">
      <nav
        aria-label={pageTitle}
        className="mx-auto mb-6 flex max-w-3xl flex-wrap items-center justify-center gap-2"
      >
        {SECTION_IDS.map((sectionId) => {
          const isActive = activeSection === sectionId;
          return (
            <button
              key={sectionId}
              type="button"
              onClick={() => selectSection(sectionId)}
              aria-current={isActive ? "true" : undefined}
              className={cn(
                "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "border-transparent bg-gradient-to-r from-[hsl(var(--logo-from))] to-[hsl(var(--logo-to))] text-white"
                  : "border-border/70 bg-background/80 text-foreground hover:bg-muted",
              )}
            >
              {sectionLabels[sectionId]}
            </button>
          );
        })}
      </nav>

      <div className="mx-auto max-w-5xl">
        <section
          id="support"
          hidden={activeSection !== "support"}
          className="scroll-mt-24 rounded-xl border bg-muted/30 p-6 md:p-8"
        >
          <div className="flex flex-col items-center text-center">
            <div className={sectionIconClassName} aria-hidden>
              <HandHeart className="size-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold tracking-tight">
              {donation.title}
            </h2>
            <p className="mt-3 text-sm text-muted-foreground md:text-base">
              {donation.body}
            </p>

            {showCards ? (
              <div className="mt-6 w-full">
                <DonationCardsList cards={donationCards} />
              </div>
            ) : null}

            {showCards ? (
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                {donation.disclaimer}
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
                  {donation.cta}
                </Link>
              </Button>
              {!showCards ? (
                <p className="text-xs text-muted-foreground">{donation.ctaHint}</p>
              ) : null}
            </div>
          </div>
        </section>

        <section
          id="advertise"
          hidden={activeSection !== "advertise"}
          className="scroll-mt-24 rounded-xl border bg-muted/30 p-6 md:p-8"
        >
          <div className="flex flex-col items-center text-center">
            <div className={sectionIconClassName} aria-hidden>
              <Megaphone className="size-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold tracking-tight">
              {advertise.title}
            </h2>
            <p className="mt-3 text-sm font-medium text-foreground md:text-base">
              {advertise.subtitle}
            </p>
            <p className="mt-3 text-sm text-muted-foreground md:text-base">
              {advertise.body}
            </p>
            <ul className="mt-5 w-full space-y-3 text-left">
              {advertise.placements.map((placement) => (
                <li
                  key={placement.title}
                  className="rounded-lg border border-border/60 bg-background/80 p-4"
                >
                  <h3 className="text-sm font-semibold tracking-tight">
                    {placement.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {placement.description}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-muted-foreground">{advertise.hint}</p>
            <div className="mt-6 flex w-full flex-col items-center">
              <Button variant="gradient" className="w-full sm:w-auto" asChild>
                <Link href="/help/contact" prefetch={false}>
                  <MessageCircle aria-hidden />
                  {advertise.cta}
                </Link>
              </Button>
            </div>
          </div>
        </section>

        <section
          id="custom"
          hidden={activeSection !== "custom"}
          className="scroll-mt-24 rounded-xl border bg-muted/30 p-6 md:p-8"
        >
          <div className="text-center">
            <div className={cn(sectionIconClassName, "mx-auto")} aria-hidden>
              <Blocks className="size-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold tracking-tight">
              {custom.title}
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-muted-foreground md:text-base">
              {custom.subtitle}
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {custom.examples.map((example, index) => {
              const key = CUSTOM_EXAMPLE_KEYS[index];
              const Icon = key ? CUSTOM_EXAMPLE_ICONS[key] : Blocks;
              return (
                <article
                  key={example.title}
                  className="rounded-xl border border-border/60 bg-background/80 p-4 text-left"
                >
                  <div className={cn(sectionIconClassName, "mb-3 size-9")} aria-hidden>
                    <Icon className="size-4" />
                  </div>
                  <h3 className="text-sm font-semibold tracking-tight">
                    {example.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {example.description}
                  </p>
                </article>
              );
            })}
          </div>

          <div className="mt-8 text-center">
            <p className="text-sm text-muted-foreground">{custom.note}</p>
            <div className="mt-4">
              <Button variant="gradient" asChild>
                <Link href="/help/contact" prefetch={false}>
                  <MessageCircle aria-hidden />
                  {custom.cta}
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
