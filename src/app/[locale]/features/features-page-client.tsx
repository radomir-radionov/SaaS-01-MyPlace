"use client";

import {Navbar} from "@/domains/marketing/components/navbar";
import {Button} from "@/shared/components/ui/button";
import {Badge} from "@/shared/components/ui/badge";
import {Link} from "@/shared/i18n/navigation";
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
import {useTranslations} from "next-intl";

export default function FeaturesPageClient() {
  const t = useTranslations("features");

  return (
    <div className="min-h-screen flex flex-col font-sans bg-background">
      <Navbar />

      <section className="py-20 px-4 bg-muted/30">
        <div className="container mx-auto text-center max-w-4xl">
          <Badge className="mb-6 bg-accent/10 text-accent hover:bg-accent/20 border-accent/20 px-4 py-1.5 rounded-full text-sm font-semibold">
            {t("badge")}
          </Badge>
          <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight text-foreground">
            {t("heroTitleBefore")}{" "}
            <span className="text-primary">{t("heroTitleHighlight")}</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
            {t("heroSubtitle")}
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/sign-up">
              <Button
                size="lg"
                className="h-12 px-8 rounded-full bg-accent hover:bg-accent/90 text-white shadow-lg shadow-accent/20"
              >
                {t("ctaStart")}
              </Button>
            </Link>
            <Link href="/pricing">
              <Button
                size="lg"
                variant="outline"
                className="h-12 px-8 rounded-full border-primary/20 hover:bg-primary/5 hover:text-primary"
              >
                {t("ctaPricing")}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-24 container mx-auto px-4">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          <FeatureDetail
            icon={<Globe className="size-6 text-primary" />}
            title={t("cards.socialShop.title")}
            description={t("cards.socialShop.description")}
          />
          <FeatureDetail
            icon={<Calendar className="size-6 text-primary" />}
            title={t("cards.bookings.title")}
            description={t("cards.bookings.description")}
          />
          <FeatureDetail
            icon={<Smartphone className="size-6 text-primary" />}
            title={t("cards.social.title")}
            description={t("cards.social.description")}
          />
          <FeatureDetail
            icon={<Zap className="size-6 text-primary" />}
            title={t("cards.dm.title")}
            description={t("cards.dm.description")}
          />
          <FeatureDetail
            icon={<BarChart3 className="size-6 text-primary" />}
            title={t("cards.trust.title")}
            description={t("cards.trust.description")}
          />
          <FeatureDetail
            icon={<Shield className="size-6 text-primary" />}
            title={t("cards.payments.title")}
            description={t("cards.payments.description")}
          />
        </div>
      </section>

      <section className="py-24 bg-primary text-primary-foreground overflow-hidden relative">
        <div className="container mx-auto px-4 relative z-10">
          <div className="flex flex-col lg:flex-row items-center gap-12">
            <div className="flex-1 space-y-6">
              <h2 className="text-3xl md:text-4xl font-bold">{t("midTitle")}</h2>
              <p className="text-primary-foreground/80 text-lg leading-relaxed max-w-xl">
                {t("midSubtitle")}
              </p>
              <ul className="space-y-3">
                <li className="flex items-center gap-3">
                  <div className="size-6 rounded-full bg-white/20 flex items-center justify-center">
                    <Check className="size-4" />
                  </div>
                  {t("midBullets.b1")}
                </li>
                <li className="flex items-center gap-3">
                  <div className="size-6 rounded-full bg-white/20 flex items-center justify-center">
                    <Check className="size-4" />
                  </div>
                  {t("midBullets.b2")}
                </li>
                <li className="flex items-center gap-3">
                  <div className="size-6 rounded-full bg-white/20 flex items-center justify-center">
                    <Check className="size-4" />
                  </div>
                  {t("midBullets.b3")}
                </li>
              </ul>
            </div>

            <div className="flex-1">
              <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 shadow-2xl space-y-4">
                <p className="text-base font-semibold text-white/90">{t("mockTitle")}</p>
                <p className="text-white/80 text-sm">{t("mockBody")}</p>
                <ul className="text-white/75 text-xs space-y-1 list-disc list-inside">
                  <li>{t("mockList.l1")}</li>
                  <li>{t("mockList.l2")}</li>
                  <li>{t("mockList.l3")}</li>
                  <li>{t("mockList.l4")}</li>
                </ul>
                <div className="rounded-2xl bg-white text-slate-900 px-4 py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="size-9 rounded-full bg-slate-200" />
                    <div>
                      <p className="text-sm font-semibold leading-tight">{t("mockStudio")}</p>
                      <p className="text-[11px] text-slate-500 leading-tight">
                        {t("mockTagline")}
                      </p>
                      <p className="text-[11px] text-slate-500 leading-tight">
                        {t("mockLocation")}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-[11px] text-emerald-600 font-semibold">
                      {t("mockRated")}
                    </span>
                    <span className="text-[11px] text-slate-500">{t("mockReviews")}</span>
                    <Link
                      href="/business/luxe-salon"
                      className="text-[11px] text-blue-600 font-semibold hover:text-blue-700"
                    >
                      {t("mockDemoLink")}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-1/2 h-full bg-white/5 skew-x-12 transform origin-top-right" />
      </section>

      <section className="py-24 text-center">
        <div className="container mx-auto px-4 max-w-3xl">
          <h2 className="text-3xl font-bold mb-6">{t("bottomTitle")}</h2>
          <p className="text-muted-foreground mb-8 text-lg">{t("bottomSubtitle")}</p>
          <Link href="/sign-up">
            <Button
              size="lg"
              className="h-14 px-10 rounded-full text-lg bg-accent hover:bg-accent/90 text-white shadow-xl shadow-accent/20"
            >
              {t("bottomCta")} <ArrowRight className="ml-2 size-5" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}

function FeatureDetail({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="p-8 rounded-2xl border bg-card hover:shadow-lg transition-all duration-300 hover:-translate-y-1 group">
      <div className="mb-6 w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
        {icon}
      </div>
      <h3 className="text-xl font-bold mb-3 group-hover:text-primary transition-colors">{title}</h3>
      <p className="text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}
