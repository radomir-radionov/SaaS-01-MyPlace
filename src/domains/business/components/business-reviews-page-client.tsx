"use client";

import { useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Link } from "@/shared/i18n/navigation";
import { Button } from "@/shared/components/ui/button";
import { useBusinessBySlug } from "@/domains/business/queries";
import { BusinessPublicChrome } from "@/domains/business/components/business-public-chrome";
import { BusinessPublicHeaderAccount } from "@/domains/business/components/business-public-header-account";
import { BusinessPublicPageSkeleton } from "@/domains/business/components/business-public-page-skeleton";
import { BusinessProfileBanner } from "@/domains/business/components/business-profile-hero";
import { BusinessDisplayName } from "@/domains/business/components/business-display-name";
import { BusinessReviewsSection } from "@/domains/business/components/business-reviews-section";
import { pageMainReviewsClassName } from "@/domains/business/components/business-public-page-layout";
import type { ReviewItemKind } from "@/domains/business/schemas";
import type { BusinessPublic } from "@/domains/business/schemas";

type BusinessReviewsPageClientProps = Readonly<{
  slug: string;
  initialBusiness?: BusinessPublic;
}>;

function parseReviewItemFilter(
  searchParams: ReturnType<typeof useSearchParams>,
): { itemKind?: ReviewItemKind; itemId?: number } {
  const itemKindRaw = searchParams.get("itemKind");
  const itemIdRaw = searchParams.get("itemId");
  if (itemKindRaw !== "service" && itemKindRaw !== "product") {
    return {};
  }
  const itemId = Number.parseInt(itemIdRaw ?? "", 10);
  if (!Number.isFinite(itemId) || itemId <= 0) {
    return {};
  }
  return { itemKind: itemKindRaw, itemId };
}

export function BusinessReviewsPageClient({
  slug,
  initialBusiness,
}: BusinessReviewsPageClientProps) {
  const t = useTranslations("business");
  const tr = useTranslations("business.reviews");
  const searchParams = useSearchParams();
  const itemFilter = useMemo(
    () => parseReviewItemFilter(searchParams),
    [searchParams],
  );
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
    <div className="flex min-h-screen min-w-0 flex-col overflow-x-clip bg-brand-bg font-sans">
      <BusinessPublicChrome
        showBack
        backFallbackHref={profileHref}
        backLabel={tr("backToProfile")}
        onShareClick={handleShare}
        account={<BusinessPublicHeaderAccount />}
      />
      <div className="min-w-0 pt-16">
        <BusinessProfileBanner banner={business.banner} />
        <main className={pageMainReviewsClassName()}>
          <div className="business-card relative mb-4 min-w-0 p-4 min-[375px]:mb-6 min-[375px]:p-6 sm:mb-8 sm:px-10 sm:py-8">
            <div className="min-w-0 text-center min-[375px]:text-left">
              <h1 className="text-balance text-xl font-bold tracking-tight text-brand-text min-[375px]:text-2xl sm:text-3xl">
                <BusinessDisplayName name={business.name} slug={business.slug} />
              </h1>
              <p className="mt-1.5 text-xs text-brand-muted min-[375px]:mt-2 min-[375px]:text-sm">
                {itemFilter.itemKind && itemFilter.itemId
                  ? tr("itemFilterSubtitle")
                  : tr("pageSubtitle")}
              </p>
            </div>
          </div>
          <BusinessReviewsSection
            businessId={business.id}
            slug={slug}
            itemKind={itemFilter.itemKind}
            itemId={itemFilter.itemId}
          />
        </main>
      </div>
    </div>
  );
}
