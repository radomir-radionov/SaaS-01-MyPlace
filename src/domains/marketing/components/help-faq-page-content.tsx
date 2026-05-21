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
      <section>
        <h1 className="mb-6 text-center text-2xl font-bold md:text-3xl">{t("faqTitle")}</h1>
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
