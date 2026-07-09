import { getLocale, getTranslations } from "next-intl/server";

import {
  getLegalOperatorDetailsForLocale,
  hasConfiguredLegalOperatorDetails,
  PRIVACY_POLICY_VERSION,
} from "@/domains/marketing/lib/legal";
import { PrivacyConsentCapture } from "@/domains/auth/components/privacy-consent-capture";

const SECTION_KEYS = [
  "operator",
  "dataCollected",
  "purposes",
  "processors",
  "retention",
  "rights",
  "contact",
  "changes",
] as const;

const OPERATOR_SECTION_KEYS = new Set<(typeof SECTION_KEYS)[number]>([
  "operator",
  "rights",
  "contact",
]);

type PrivacyPolicyPageContentProps = Readonly<{
  consentRequired?: boolean;
}>;

function sectionBodyClassName(): string {
  return "whitespace-pre-line text-sm leading-relaxed text-muted-foreground sm:text-base";
}

export async function PrivacyPolicyPageContent({
  consentRequired = false,
}: PrivacyPolicyPageContentProps) {
  const [t, locale] = await Promise.all([
    getTranslations("privacy"),
    getLocale(),
  ]);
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
          {t("versionLabel", { version: PRIVACY_POLICY_VERSION })}
        </p>
        {showLawyerDisclaimer ? (
          <p className="mt-4 rounded-lg border border-dashed border-muted-foreground/30 bg-muted/40 px-4 py-3 text-xs text-muted-foreground sm:text-sm">
            {t("lawyerDisclaimer")}
          </p>
        ) : null}
      </header>

      {consentRequired ? (
        <div className="mb-8 space-y-4">
          <div
            className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
            role="alert"
          >
            {t("consentRequiredBanner")}
          </div>
          <PrivacyConsentCapture />
        </div>
      ) : null}

      <div className="space-y-8">
        {SECTION_KEYS.map((key) => (
          <section key={key} aria-labelledby={`privacy-section-${key}`}>
            <h2
              id={`privacy-section-${key}`}
              className="mb-3 text-lg font-semibold"
            >
              {t(`sections.${key}.title`)}
            </h2>
            <div className={sectionBodyClassName()}>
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
