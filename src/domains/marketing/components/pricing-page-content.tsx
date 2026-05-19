import {getTranslations} from "next-intl/server";
import {PricingPlansSection} from "@/domains/marketing/components/pricing-plans-section";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/components/ui/accordion";
import {cn} from "@/shared/lib/utils";

type PricingPageContentProps = Readonly<{
  locale: string;
  variant?: "shell" | "marketing";
}>;

export async function PricingPageContent({
  locale,
  variant = "shell",
}: PricingPageContentProps) {
  const t = await getTranslations({locale, namespace: "pricing"});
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
              "mb-6 font-bold tracking-tight",
              isShell ? "text-3xl md:text-4xl" : "text-4xl md:text-5xl",
            )}
          >
            {t("title")}
          </h1>
          <p
            className={cn(
              "text-muted-foreground",
              isShell ? "mb-8 text-lg" : "mb-12 text-xl",
            )}
          >
            {t("subtitle")}
          </p>
        </div>

        <div className={cn(!isShell && "container px-4")}>
          <PricingPlansSection />
        </div>
      </section>

      <section
        className={cn(
          "bg-muted/30",
          isShell ? "py-8 md:py-10" : "px-4 py-20",
        )}
      >
        <div
          className={cn(
            "mx-auto max-w-3xl",
            !isShell && "container px-4",
          )}
        >
          <h2 className="mb-10 text-center text-3xl font-bold">
            {t("faqTitle")}
          </h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="cancelAnytime">
              <AccordionTrigger>{t("faq.cancelAnytime.question")}</AccordionTrigger>
              <AccordionContent>
                {t("faq.cancelAnytime.answer")}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="transactionFee">
              <AccordionTrigger>{t("faq.transactionFee.question")}</AccordionTrigger>
              <AccordionContent>
                {t("faq.transactionFee.answer")}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="customDomain">
              <AccordionTrigger>{t("faq.customDomain.question")}</AccordionTrigger>
              <AccordionContent>
                {t("faq.customDomain.answer")}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="freeTrial">
              <AccordionTrigger>
                {t("faq.freeTrial.question")}
              </AccordionTrigger>
              <AccordionContent>
                {t("faq.freeTrial.answer")}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </section>
    </>
  );
}
