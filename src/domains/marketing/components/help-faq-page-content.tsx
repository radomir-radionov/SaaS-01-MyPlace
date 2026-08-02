import { getTranslations } from "next-intl/server";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/components/ui/accordion";
import { cn } from "@/shared/lib/utils";

const FAQ_KEYS = [
  "createPage",
  "contactBusiness",
  "reportContent",
  "deleteAccount",
  "account",
] as const;

const faqItemClass =
  "rounded-xl border border-slate-200/90 bg-card shadow-sm transition-[border-color,box-shadow] hover:border-slate-300 has-[[data-state=open]]:border-[hsl(var(--logo-from))] has-[[data-state=open]]:shadow-[0_0_0_1px_hsl(var(--logo-from)/0.35)]";

const faqTriggerClass =
  "gap-4 py-4 text-left text-base font-semibold leading-snug text-foreground hover:no-underline md:py-5 md:text-[1.0625rem] [&[data-state=open]]:text-[hsl(var(--logo-from))] [&>svg]:size-5 [&>svg]:shrink-0 [&>svg]:text-slate-400 [&[data-state=open]>svg]:text-[hsl(var(--logo-from))]";

const faqContentClass =
  "text-sm leading-relaxed text-muted-foreground md:text-[0.9375rem]";

type HelpFaqPageContentProps = Readonly<{
  locale: string;
}>;

export async function HelpFaqPageContent({ locale }: HelpFaqPageContentProps) {
  const t = await getTranslations({ locale, namespace: "help" });

  return (
    <div className="w-full pb-4">
      <header className="mb-8 md:mb-10">
        <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
          {t("faqTitle")}
        </h1>
      </header>

      <Accordion type="single" collapsible className="flex w-full flex-col gap-3">
        {FAQ_KEYS.map((key) => (
          <AccordionItem
            key={key}
            value={key}
            className={cn(
              faqItemClass,
              "border-b-slate-200/90 px-4 last:border-b md:px-5",
            )}
          >
            <AccordionTrigger className={faqTriggerClass}>
              {t(`faq.${key}.question`)}
            </AccordionTrigger>
            <AccordionContent className={faqContentClass}>
              {t(`faq.${key}.answer`)}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
