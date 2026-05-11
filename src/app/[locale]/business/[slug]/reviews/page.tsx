"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import { Button } from "@/shared/components/ui/button";
import { useBusinessBySlug } from "@/domains/business/queries";
import { BusinessBannerHeader } from "@/domains/business/components/business-banner-header";
import { BusinessReviewsSection } from "@/domains/business/components/business-reviews-section";

export default function BusinessReviewsPage() {
  const t = useTranslations("business");
  const tr = useTranslations("business.reviews");
  const params = useParams();
  const slug = typeof params.slug === "string" ? params.slug : "";

  const { data: business, isLoading, error } = useBusinessBySlug(slug);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-muted-foreground">{t("loading")}</p>
      </div>
    );
  }

  if (error || !business) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">{t("notFound")}</p>
          <Link href="/">
            <Button>{t("backHome")}</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col font-sans bg-slate-50">
      <BusinessBannerHeader
        businessName={business.name}
        bannerUrl={business.banner}
        backHref={`/business/${slug}`}
        backLabel={tr("backToProfile")}
      />

      <div className="container mx-auto px-4 max-w-4xl -mt-16 relative z-10 flex-1 pb-20">
        <section className="py-20 lg:py-28 px-4 sm:px-6 overflow-hidden bg-gradient-to-b from-slate-50 to-white rounded-2xl border border-slate-100 shadow-sm">
          <div className="text-center max-w-3xl mx-auto mb-12 lg:mb-16">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
              {business.name}
            </h1>
            <p className="text-lg text-slate-500 mt-3 leading-relaxed">
              {tr("pageSubtitle")}
            </p>
          </div>
          <BusinessReviewsSection businessId={business.id} slug={slug} />
        </section>
      </div>
    </div>
  );
}
