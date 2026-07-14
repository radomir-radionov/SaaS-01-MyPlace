import { getTranslations } from "next-intl/server";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/components/ui/accordion";

const FAQ_KEYS = [
  "createPage",
  "contactBusiness",
  "reportContent",
  "deleteAccount",
  "account",
] as const;

type HelpFaqPageContentProps = Readonly<{
  locale: string;
}>;

export async function HelpFaqPageContent({ locale }: HelpFaqPageContentProps) {
  const t = await getTranslations({ locale, namespace: "help" });

  return (
    <div className="w-full">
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
