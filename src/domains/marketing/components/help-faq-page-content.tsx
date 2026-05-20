import { getTranslations } from "next-intl/server";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/components/ui/accordion";

const FAQ_KEYS = [
  "createPage",
  "pricing",
  "contactBusiness",
  "account",
] as const;

export async function HelpFaqPageContent() {
  const t = await getTranslations("help");

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:py-10">
      <header className="mb-10 text-center">
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">{t("subtitle")}</p>
      </header>

      <section>
        <h2 className="mb-6 text-center text-2xl font-bold">{t("faqTitle")}</h2>
        <Accordion type="single" collapsible className="w-full">
          {FAQ_KEYS.map((key) => (
            <AccordionItem key={key} value={key}>
              <AccordionTrigger>
                {t(`faq.${key}.question`)}
              </AccordionTrigger>
              <AccordionContent>{t(`faq.${key}.answer`)}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </div>
  );
}
