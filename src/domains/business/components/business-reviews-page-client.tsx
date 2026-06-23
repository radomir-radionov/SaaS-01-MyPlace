"use client";

import { useCallback } from "react";
import { Share2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link } from "@/shared/i18n/navigation";
import { Button } from "@/shared/components/ui/button";
import { useBusinessBySlug } from "@/domains/business/queries";
import { BusinessPublicChrome } from "@/domains/business/components/business-public-chrome";
import { BusinessPublicHeaderAccount } from "@/domains/business/components/business-public-header-account";
import { BusinessPublicPageSkeleton } from "@/domains/business/components/business-public-page-skeleton";
import { BusinessProfileBanner } from "@/domains/business/components/business-profile-hero";
import { BusinessReviewsSection } from "@/domains/business/components/business-reviews-section";
import { pageMainReviewsClassName } from "@/domains/business/components/business-public-page-layout";
import type { BusinessPublic } from "@/domains/business/schemas";

type BusinessReviewsPageClientProps = Readonly<{
  slug: string;
  initialBusiness?: BusinessPublic;
}>;

export function BusinessReviewsPageClient({
  slug,
  initialBusiness,
}: BusinessReviewsPageClientProps) {
  const t = useTranslations("business");
  const tr = useTranslations("business.reviews");
  const { data: business, isLoading, error } = useBusinessBySlug(slug, {
    initialData: initialBusiness,
  });

  const handleShare = useCallback(() => {
    if (typeof window === "undefined") return;
    void navigator.clipboard.writeText(window.location.href).then(
      () => toast.success(t("toast.linkCopied")),
      () => toast.error(t("toast.copyFailed")),
    );
  }, [t]);

  if (isLoading) {
    return <BusinessPublicPageSkeleton />;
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
        showBack
        backFallbackHref={profileHref}
        backLabel={tr("backToProfile")}
        account={<BusinessPublicHeaderAccount />}
      />
      <div className="pt-16">
        <BusinessProfileBanner banner={business.banner} />
        <main className={pageMainReviewsClassName()}>
          <div className="business-card relative mb-8 p-6 sm:px-10 sm:py-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 text-center sm:text-left">
                <h1 className="text-3xl font-bold tracking-tight text-brand-text">
                  {business.name}
                </h1>
                <p className="mt-2 text-sm text-brand-muted">{tr("pageSubtitle")}</p>
              </div>
              <button
                type="button"
                onClick={handleShare}
                className="business-btn-secondary mx-auto flex shrink-0 items-center gap-2 !px-4 !py-2 sm:mx-0"
              >
                <Share2 className="h-4 w-4" aria-hidden />
                <span>{t("share")}</span>
              </button>
            </div>
          </div>
          <BusinessReviewsSection businessId={business.id} slug={slug} />
        </main>
      </div>
    </div>
  );
}
