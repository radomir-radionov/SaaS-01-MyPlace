"use client";

import type { ReactNode } from "react";
import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link } from "@/shared/i18n/navigation";
import { Button } from "@/shared/components/ui/button";
import {
  useBusinessBySlug,
  useServicesByBusinessId,
  useGoodsByBusinessId,
} from "@/domains/business/queries";
import { UNCATEGORIZED } from "@/domains/business/components/business-catalogue-utils";
import { BusinessPublicChrome } from "@/domains/business/components/business-public-chrome";
import {
  BusinessProfileBanner,
  BusinessProfileCard,
} from "@/domains/business/components/business-profile-hero";
import { BusinessCatalogueSection } from "@/domains/business/components/business-catalogue-section";
import { BusinessLocationExperienceSection } from "@/domains/business/components/business-location-experience-section";
import { BusinessSelectionBar } from "@/domains/business/components/business-selection-bar";

export type BusinessPublicPageContentProps = Readonly<{
  slug: string;
  /** When true, renders inside the dashboard shell (no full-page chrome). */
  embedded?: boolean;
}>;

export function BusinessPublicPageContent({
  slug,
  embedded = false,
}: BusinessPublicPageContentProps) {
  const t = useTranslations("business");
  const { data: business, isLoading, error } = useBusinessBySlug(slug);
  const { data: services = [] } = useServicesByBusinessId(business?.id);
  const { data: goodsList = [] } = useGoodsByBusinessId(business?.id);

  const [selectionCount, setSelectionCount] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);

  const formatCategory = useCallback(
    (c: string) => (c === UNCATEGORIZED ? t("otherCategory") : c),
    [t],
  );

  const notifyComingSoon = useCallback(() => {
    toast.info(t("comingSoon"));
  }, [t]);

  const handleToggleFavorite = useCallback(() => {
    setIsFavorite((prev) => {
      const next = !prev;
      toast.success(
        next ? t("toast.favoriteAdded") : t("toast.favoriteRemoved"),
      );
      return next;
    });
  }, [t]);

  function handleShare() {
    if (typeof window === "undefined") return;
    const publicPath = `/business/${slug}`;
    const url = embedded
      ? `${window.location.origin}${publicPath}`
      : window.location.href;
    void navigator.clipboard.writeText(url).then(
      () => toast.success(t("toast.linkCopied")),
      () => toast.error(t("toast.copyFailed")),
    );
  }

  const handleCheckout = useCallback(() => {
    notifyComingSoon();
    setSelectionCount(0);
  }, [notifyComingSoon]);

  const showChrome = !embedded;

  return (
    <BusinessPublicPageRoot embedded={embedded}>
      {showChrome ? (
        <BusinessPublicChrome onShare={handleShare} showBack />
      ) : null}

      {isLoading ? (
        <div className="flex flex-1 items-center justify-center py-24">
          <p className="text-brand-muted">{t("loading")}</p>
        </div>
      ) : error || !business ? (
        <div className="flex flex-1 items-center justify-center py-24">
          <div className="text-center">
            <p className="mb-4 text-brand-muted">{t("notFound")}</p>
            <Link href="/">
              <Button>{t("backHome")}</Button>
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className={showChrome ? "pt-16" : undefined}>
            <BusinessProfileBanner banner={business.banner} />
            <main className="relative mx-auto max-w-5xl -mt-12 px-6 pb-20 sm:-mt-16">
              <BusinessProfileCard
                business={business}
                slug={slug}
                onFollow={notifyComingSoon}
                isFavorite={isFavorite}
                onToggleFavorite={handleToggleFavorite}
                onMessage={notifyComingSoon}
                onMore={handleShare}
              />
              <BusinessLocationExperienceSection
                business={business}
                slug={slug}
                services={services}
                goods={goodsList}
              />
              <BusinessCatalogueSection
                businessId={business.id}
                slug={slug}
                services={services}
                goods={goodsList}
                formatCategory={formatCategory}
              />
            </main>
          </div>
          <BusinessSelectionBar
            count={selectionCount}
            onCheckout={handleCheckout}
          />
        </>
      )}
    </BusinessPublicPageRoot>
  );
}

function BusinessPublicPageRoot({
  embedded,
  children,
}: {
  embedded: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`flex min-h-screen flex-col font-sans ${
        embedded ? "-mx-2 bg-brand-bg sm:mx-0" : "bg-brand-bg pb-20"
      }`}
    >
      {children}
    </div>
  );
}
