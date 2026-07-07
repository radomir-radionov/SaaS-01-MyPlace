import { getTranslations } from "next-intl/server";

import { PRIVACY_POLICY_VERSION } from "@/domains/marketing/lib/legal";
import { cn } from "@/shared/lib/utils";

const SECTION_KEYS = [
  "operator",
  "dataCollected",
  "purposes",
  "processors",
  "retention",
  "rights",
  "contact",
  "changes",
  "nextSteps",
] as const;

type PrivacyPolicyPageContentProps = Readonly<{
  consentRequired?: boolean;
}>;

function sectionBodyClassName(key: (typeof SECTION_KEYS)[number]): string {
  if (key === "nextSteps") {
    return "whitespace-pre-line rounded-lg border border-amber-200 bg-amber-50/80 p-4 text-sm leading-relaxed text-amber-950";
  }
  return "whitespace-pre-line text-sm leading-relaxed text-muted-foreground sm:text-base";
}

export async function PrivacyPolicyPageContent({
  consentRequired = false,
}: PrivacyPolicyPageContentProps) {
  const t = await getTranslations("privacy");

  return (
    <div className="mx-auto w-full max-w-3xl">
      <header className="mb-8 text-center">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{t("title")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("lastUpdated")}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("versionLabel", { version: PRIVACY_POLICY_VERSION })}
        </p>
        <p className="mt-4 rounded-lg border border-dashed border-muted-foreground/30 bg-muted/40 px-4 py-3 text-xs text-muted-foreground sm:text-sm">
          {t("lawyerDisclaimer")}
        </p>
      </header>

      {consentRequired ? (
        <div
          className="mb-8 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {t("consentRequiredBanner")}
        </div>
      ) : null}

      <div className="space-y-8">
        {SECTION_KEYS.map((key) => (
          <section key={key} aria-labelledby={`privacy-section-${key}`}>
            <h2
              id={`privacy-section-${key}`}
              className={cn(
                "mb-3 text-lg font-semibold",
                key === "nextSteps" && "text-amber-900",
              )}
            >
              {t(`sections.${key}.title`)}
            </h2>
            <div className={sectionBodyClassName(key)}>
              {t(`sections.${key}.body`)}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
