"use client";

import type { ReactNode } from "react";
import { MarketingHeroHighlight } from "@/domains/marketing/components/about-shared";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { Link } from "@/shared/i18n/navigation";
import {
  Check,
  Zap,
  Calendar,
  Shield,
  Smartphone,
  Globe,
  BarChart3,
  ArrowRight,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/shared/lib/utils";

export type AboutOwnerFeaturesSectionProps = Readonly<{
  ctaPricingHref?: string;
  compact?: boolean;
}>;

export function AboutOwnerFeaturesSection({
  ctaPricingHref = "/pricing",
  compact = false,
}: AboutOwnerFeaturesSectionProps) {
  const t = useTranslations("features");

  return (
    <>
      <section
        className={cn(
          "border-t bg-muted/30",
          compact ? "px-0 py-10" : "px-4 py-20",
        )}
      >
        <div
          className={cn(
            "mx-auto max-w-4xl text-center",
            !compact && "container",
          )}
        >
          <Badge className="mb-6 rounded-full border-accent/20 bg-accent/10 px-4 py-1.5 text-sm font-semibold text-accent hover:bg-accent/20">
            {t("badge")}
          </Badge>
          <h2 className="mb-6 text-4xl font-bold tracking-tight text-foreground md:text-5xl">
            {t("heroTitleBefore")}{" "}
            <MarketingHeroHighlight>{t("heroTitleHighlight")}</MarketingHeroHighlight>
          </h2>
          <p className="mx-auto mb-10 max-w-2xl text-xl text-muted-foreground">
            {t("heroSubtitle")}
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/sign-up">
              <Button
                size="lg"
                className="h-12 rounded-full bg-primary px-8 text-lg shadow-lg shadow-primary/20 hover:bg-primary/90"
              >
                {t("ctaStart")}
              </Button>
            </Link>
            <Link href={ctaPricingHref}>
              <Button
                size="lg"
                variant="outline"
                className="h-12 rounded-full border-accent/20 hover:bg-accent/5 hover:text-accent"
              >
                {t("ctaPricing")}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-24">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          <FeatureDetail
            icon={<Globe className="size-6 text-accent" />}
            title={t("cards.socialShop.title")}
            description={t("cards.socialShop.description")}
          />
          <FeatureDetail
            icon={<Calendar className="size-6 text-accent" />}
            title={t("cards.bookings.title")}
            description={t("cards.bookings.description")}
          />
          <FeatureDetail
            icon={<Smartphone className="size-6 text-accent" />}
            title={t("cards.social.title")}
            description={t("cards.social.description")}
          />
          <FeatureDetail
            icon={<Zap className="size-6 text-accent" />}
            title={t("cards.dm.title")}
            description={t("cards.dm.description")}
          />
          <FeatureDetail
            icon={<BarChart3 className="size-6 text-accent" />}
            title={t("cards.trust.title")}
            description={t("cards.trust.description")}
          />
          <FeatureDetail
            icon={<Shield className="size-6 text-accent" />}
            title={t("cards.payments.title")}
            description={t("cards.payments.description")}
          />
        </div>
      </section>

      <section className="relative overflow-hidden bg-primary py-24 text-primary-foreground">
        <div className="container relative z-10 mx-auto px-4">
          <div className="flex flex-col items-center gap-12 lg:flex-row">
            <div className="flex-1 space-y-6">
              <h3 className="text-3xl font-bold md:text-4xl">{t("midTitle")}</h3>
              <p className="max-w-xl text-lg leading-relaxed text-primary-foreground/80">
                {t("midSubtitle")}
              </p>
              <ul className="space-y-3">
                <li className="flex items-center gap-3">
                  <div className="flex size-6 items-center justify-center rounded-full bg-white/20">
                    <Check className="size-4" />
                  </div>
                  {t("midBullets.b1")}
                </li>
                <li className="flex items-center gap-3">
                  <div className="flex size-6 items-center justify-center rounded-full bg-white/20">
                    <Check className="size-4" />
                  </div>
                  {t("midBullets.b2")}
                </li>
                <li className="flex items-center gap-3">
                  <div className="flex size-6 items-center justify-center rounded-full bg-white/20">
                    <Check className="size-4" />
                  </div>
                  {t("midBullets.b3")}
                </li>
              </ul>
            </div>

            <div className="flex-1">
              <div className="space-y-4 rounded-2xl border border-white/20 bg-white/10 p-6 shadow-2xl backdrop-blur-md">
                <p className="text-base font-semibold text-white/90">{t("mockTitle")}</p>
                <p className="text-sm text-white/80">{t("mockBody")}</p>
                <ul className="list-inside list-disc space-y-1 text-xs text-white/75">
                  <li>{t("mockList.l1")}</li>
                  <li>{t("mockList.l2")}</li>
                  <li>{t("mockList.l3")}</li>
                  <li>{t("mockList.l4")}</li>
                </ul>
                <div className="flex items-center justify-between gap-4 rounded-2xl bg-white px-4 py-3 text-slate-900">
                  <div className="flex items-center gap-3">
                    <div className="size-9 rounded-full bg-slate-200" />
                    <div>
                      <p className="text-sm font-semibold leading-tight">{t("mockStudio")}</p>
                      <p className="text-[11px] leading-tight text-slate-500">
                        {t("mockTagline")}
                      </p>
                      <p className="text-[11px] leading-tight text-slate-500">
                        {t("mockLocation")}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-[11px] font-semibold text-emerald-600">
                      {t("mockRated")}
                    </span>
                    <span className="text-[11px] text-slate-500">{t("mockReviews")}</span>
                    <Link
                      href="/business/demo-cafe"
                      className="text-[11px] font-semibold text-accent hover:text-accent/80"
                    >
                      {t("mockDemoLink")}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="absolute right-0 top-0 h-full w-1/2 origin-top-right skew-x-12 transform bg-white/5" />
      </section>

      <section className="py-24 text-center">
        <div className="container mx-auto max-w-3xl px-4">
          <h3 className="mb-6 text-3xl font-bold">{t("bottomTitle")}</h3>
          <p className="mb-8 text-lg text-muted-foreground">{t("bottomSubtitle")}</p>
          <Link href="/sign-up">
            <Button
              size="lg"
              className="h-14 rounded-full bg-primary px-10 text-lg shadow-xl shadow-primary/20 hover:bg-primary/90"
            >
              {t("bottomCta")} <ArrowRight className="ml-2 size-5" />
            </Button>
          </Link>
        </div>
      </section>
    </>
  );
}

function FeatureDetail({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="group rounded-2xl border bg-card p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-accent/10 transition-transform duration-300 group-hover:scale-110">
        {icon}
      </div>
      <h4 className="mb-3 text-xl font-bold transition-colors group-hover:text-accent">
        {title}
      </h4>
      <p className="leading-relaxed text-muted-foreground">{description}</p>
    </div>
  );
}
