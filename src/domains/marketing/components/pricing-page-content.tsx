import {getTranslations} from "next-intl/server";
import {PricingPlansSection} from "@/domains/marketing/components/pricing-plans-section";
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
    </>
  );
}
