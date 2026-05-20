"use client";

import { useCallback } from "react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link } from "@/shared/i18n/navigation";
import { Button } from "@/shared/components/ui/button";
import { useBusinessBySlug } from "@/domains/business/queries";
import { BusinessPublicChrome } from "@/domains/business/components/business-public-chrome";
import { BusinessPublicHeaderAccount } from "@/domains/business/components/business-public-header-account";
import { BusinessProfileBanner } from "@/domains/business/components/business-profile-hero";
import { BusinessReviewsSection } from "@/domains/business/components/business-reviews-section";

export default function BusinessReviewsPage() {
  const t = useTranslations("business");
  const tr = useTranslations("business.reviews");
  const params = useParams();
  const slug = typeof params.slug === "string" ? params.slug : "";

  const { data: business, isLoading, error } = useBusinessBySlug(slug);

  const handleShare = useCallback(() => {
    if (typeof window === "undefined") return;
    void navigator.clipboard.writeText(window.location.href).then(
      () => toast.success(t("toast.linkCopied")),
      () => toast.error(t("toast.copyFailed")),
    );
  }, [t]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-bg font-sans">
        <p className="text-brand-muted">{t("loading")}</p>
      </div>
    );
  }

  if (error || !business) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-bg px-4 font-sans">
        <div className="text-center">
          <p className="mb-4 text-brand-muted">{t("notFound")}</p>
          <Link href="/">
            <Button>{t("backHome")}</Button>
          </Link>
        </div>
      </div>
    );
  }

  const profileHref = `/business/${slug}`;

  return (
    <div className="flex min-h-screen flex-col bg-brand-bg pb-20 font-sans">
      <BusinessPublicChrome
        onShare={handleShare}
        showBack
        backHref={profileHref}
        backLabel={tr("backToProfile")}
        account={<BusinessPublicHeaderAccount />}
      />
      <div className="pt-16">
        <BusinessProfileBanner banner={business.banner} />
        <main className="relative mx-auto max-w-5xl -mt-12 px-6 pb-20 sm:-mt-16">
          <div className="business-card mb-8 p-6 text-center sm:px-10 sm:py-8">
            <h1 className="text-3xl font-bold tracking-tight text-brand-text">
              {business.name}
            </h1>
            <p className="mt-2 text-sm text-brand-muted">{tr("pageSubtitle")}</p>
          </div>
          <BusinessReviewsSection businessId={business.id} slug={slug} />
        </main>
      </div>
    </div>
  );
}
