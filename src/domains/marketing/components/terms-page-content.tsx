import { getTranslations } from "next-intl/server";

import {
  getLegalOperatorDetailsForLocale,
  hasConfiguredLegalOperatorDetails,
  TERMS_OF_SERVICE_VERSION,
} from "@/domains/marketing/lib/legal";

const SECTION_KEYS = [
  "operator",
  "service",
  "account",
  "contentRules",
  "moderation",
  "userResponsibility",
  "donations",
  "disclaimer",
  "changes",
  "law",
] as const;

const OPERATOR_SECTION_KEYS = new Set<(typeof SECTION_KEYS)[number]>([
  "operator",
  "account",
  "law",
]);

type TermsPageContentProps = Readonly<{
  locale: string;
}>;

export async function TermsPageContent({ locale }: TermsPageContentProps) {
  const t = await getTranslations({ locale, namespace: "terms" });
  const operator = getLegalOperatorDetailsForLocale(locale);
  const operatorValues = {
    operatorName: operator.name,
    operatorEmail: operator.email,
    operatorAddress: operator.address,
  };
  const showLawyerDisclaimer = !hasConfiguredLegalOperatorDetails();

  return (
    <div className="mx-auto w-full max-w-3xl">
      <header className="mb-8 text-center">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{t("title")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("lastUpdated")}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("versionLabel", { version: TERMS_OF_SERVICE_VERSION })}
        </p>
        {showLawyerDisclaimer ? (
          <p className="mt-4 rounded-lg border border-dashed border-muted-foreground/30 bg-muted/40 px-4 py-3 text-xs text-muted-foreground sm:text-sm">
            {t("lawyerDisclaimer")}
          </p>
        ) : null}
      </header>

      <div className="space-y-8">
        {SECTION_KEYS.map((key) => (
          <section key={key} aria-labelledby={`terms-section-${key}`}>
            <h2 id={`terms-section-${key}`} className="mb-3 text-lg font-semibold">
              {t(`sections.${key}.title`)}
            </h2>
            <div className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground sm:text-base">
              {OPERATOR_SECTION_KEYS.has(key)
                ? t(`sections.${key}.body`, operatorValues)
                : t(`sections.${key}.body`)}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
