import { getTranslations } from "next-intl/server";

import { HelpContactForm } from "@/domains/marketing/components/help-contact-form";

export async function HelpContactPageContent() {
  const t = await getTranslations("help");

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:py-10">
      <header className="mb-10 text-center">
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
          {t("contactTitle")}
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          {t("contactDescription")}
        </p>
      </header>

      <section className="rounded-xl border bg-muted/30 p-6 md:p-8">
        <HelpContactForm />
      </section>
    </div>
  );
}
