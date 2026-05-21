"use client";

import { useTranslations } from "next-intl";

import { PricingComparisonTable } from "@/domains/marketing/components/pricing-comparison-table";
import { PricingPlansSection } from "@/domains/marketing/components/pricing-plans-section";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/components/ui/accordion";
import { cn } from "@/shared/lib/utils";

type PricingPageBodyProps = Readonly<{
  variant?: "shell" | "marketing";
}>;

const FAQ_KEYS = [
  "limits",
  "buyers",
  "freeTrial",
  "cancelAnytime",
] as const;

export function PricingPageBody({ variant = "shell" }: PricingPageBodyProps) {
  const t = useTranslations("pricing");
  const isShell = variant === "shell";

  return (
    <>
      <section className={cn(isShell ? "py-8 md:py-10" : "px-4 py-20")}>
        <div
          className={cn(
            "mx-auto max-w-3xl text-center",
            !isShell && "container",
          )}
        >
          <h1
            className={cn(
              "mb-4 font-bold tracking-tight",
              isShell ? "text-3xl md:text-4xl" : "text-4xl md:text-5xl",
            )}
          >
            {t("title")}
          </h1>
          <p
            className={cn(
              "text-muted-foreground",
              isShell ? "text-lg" : "text-xl",
            )}
          >
            {t("subtitle")}
          </p>
          <p className="mx-auto mt-4 max-w-2xl text-sm text-muted-foreground">
            {t("audienceNote")}
          </p>
        </div>

        <div className={cn(!isShell && "container px-4", "mt-8 md:mt-10")}>
          <PricingPlansSection />
          <PricingComparisonTable />
        </div>
      </section>

      <section className={cn("pb-12 md:pb-16", !isShell && "container px-4")}>
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-6 text-center text-xl font-bold tracking-tight md:text-2xl">
            {t("faqTitle")}
          </h2>
          <Accordion type="single" collapsible className="w-full">
            {FAQ_KEYS.map((key) => (
              <AccordionItem key={key} value={key}>
                <AccordionTrigger className="text-left text-base">
                  {t(`faq.${key}.question`)}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground">
                  {t(`faq.${key}.answer`)}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
    </>
  );
}
