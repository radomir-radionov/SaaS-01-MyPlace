"use client";

import type { ReactNode } from "react";
import { useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link } from "@/shared/i18n/navigation";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { Button } from "@/shared/components/ui/button";
import { DataLoadError } from "@/shared/components/data-load-error";
import {
  useBusinessBySlug,
  useInfiniteProductsByBusinessId,
  useInfiniteServicesByBusinessId,
  useServicesByBusinessId,
  useProductsByBusinessId,
} from "@/domains/business/queries";
import type { BusinessPublic, Product, Service } from "@/domains/business/schemas";
import {
  UNCATEGORIZED,
  isCatalogArchivedCategory,
  isCatalogOtherCategory,
} from "@/domains/business/components/business-catalogue-utils";
import { BusinessPublicChrome } from "@/domains/business/components/business-public-chrome";
import { ReportBusinessProfileButton } from "@/domains/marketing/components/report-business-profile-button";
import { BusinessPublicHeaderAccount } from "@/domains/business/components/business-public-header-account";
import {
  BusinessProfileBanner,
  BusinessProfileCard,
} from "@/domains/business/components/business-profile-hero";
import { BusinessCatalogueSection } from "@/domains/business/components/business-catalogue-section";
import { BusinessLocationExperienceSection } from "@/domains/business/components/business-location-experience-section";
import { pageMainClassName } from "@/domains/business/components/business-public-page-layout";
import { BusinessPublicPageSkeleton } from "@/domains/business/components/business-public-page-skeleton";
import type { BusinessEditablePageBodyProps } from "@/domains/business/components/business-editable-page-body";

const BusinessEditablePageBody = dynamic(
  () =>
    import("@/domains/business/components/business-editable-page-body").then(
      (m) => m.BusinessEditablePageBody,
    ),
  {
    loading: () => <BusinessPublicPageSkeleton showChrome={false} />,
  },
);

export type BusinessPublicPageContentProps = Readonly<{
  slug: string;
  embedded?: boolean;
  editable?: boolean;
  /** Editor UI without persisting changes (shared demo preview). */
  previewOnly?: boolean;
  /** Dashboard workspace actions shown on the profile card (replaces Share). */
  workspaceActions?: ReactNode;
  initialBusiness?: BusinessPublic;
  initialServices?: Service[];
  initialProducts?: Product[];
}>;

export function BusinessPublicPageContent({
  slug,
  embedded = false,
  editable = false,
  previewOnly = false,
  workspaceActions,
  initialBusiness,
  initialServices,
  initialProducts,
}: BusinessPublicPageContentProps) {
  const t = useTranslations("business");
  const tRetry = useTranslations("errorPage");
  const { data: business, isLoading, error } = useBusinessBySlug(slug, {
    initialData: initialBusiness,
  });

  const servicesAll = useServicesByBusinessId(business?.id, {
    initialData: initialServices,
  });
  const productsAll = useProductsByBusinessId(business?.id, {
    initialData: initialProducts,
  });
  const servicesInfinite = useInfiniteServicesByBusinessId(business?.id, {
    enabled: !editable,
    initialData: initialServices,
  });
  const productsInfinite = useInfiniteProductsByBusinessId(business?.id, {
    enabled: !editable,
    initialData: initialProducts,
  });

  const services = useMemo(
    () =>
      editable
        ? (servicesAll.data ?? [])
        : (servicesInfinite.data?.pages.flat() ?? []),
    [editable, servicesAll.data, servicesInfinite.data?.pages],
  );
  const productsList = useMemo(
    () =>
      editable
        ? (productsAll.data ?? [])
        : (productsInfinite.data?.pages.flat() ?? []),
    [editable, productsAll.data, productsInfinite.data?.pages],
  );

  const catalogueLoadError =
    !editable &&
    (servicesInfinite.isError || productsInfinite.isError);

  const handleRetryCatalogue = useCallback(() => {
    void servicesInfinite.refetch();
    void productsInfinite.refetch();
  }, [servicesInfinite, productsInfinite]);

  const formatCategory = useCallback(
    (c: string) => {
      if (c === UNCATEGORIZED) return t("otherCategory");
      if (isCatalogArchivedCategory(c)) return t("archivedCategory");
      if (isCatalogOtherCategory(c)) return t("catalogCategoryOther");
      return c;
    },
    [t],
  );

  const notifyComingSoon = useCallback(() => {
    toast.info(t("comingSoon"));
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

  const showChrome = !embedded && !editable;

  const editableBodyProps: BusinessEditablePageBodyProps | null =
    business && editable
      ? {
          business,
          slug,
          showChrome,
          services,
          productsList,
          formatCategory,
          onShare: handleShare,
          previewOnly,
          workspaceActions,
        }
      : null;

  return (
    <BusinessPublicPageRoot>
      {showChrome ? (
        <BusinessPublicChrome
          showBack
          account={<BusinessPublicHeaderAccount />}
        />
      ) : null}

      {isLoading ? (
        <BusinessPublicPageSkeleton showChrome={showChrome} />
      ) : error ? (
        <div className="flex min-h-[50vh] items-center justify-center py-16">
          <div className="text-center">
            <DataLoadError
              title={t("serverError")}
              retryLabel={tRetry("tryAgain")}
              onRetry={() => window.location.reload()}
              className="text-left"
            />
          </div>
        </div>
      ) : !business ? (
        <div className="flex min-h-[50vh] items-center justify-center py-16">
          <div className="text-center">
            <p className="mb-4 text-brand-muted">{t("notFound")}</p>
            <Link href="/">
              <Button>{t("backHome")}</Button>
            </Link>
          </div>
        </div>
      ) : editable && editableBodyProps ? (
        <BusinessEditablePageBody {...editableBodyProps} />
      ) : (
        <ReadOnlyBusinessPageBody
          business={business}
          slug={slug}
          showChrome={showChrome}
          services={services}
          productsList={productsList}
          formatCategory={formatCategory}
          loadMoreServices={
            servicesInfinite.hasNextPage && !servicesInfinite.isFetchingNextPage
              ? () => void servicesInfinite.fetchNextPage()
              : undefined
          }
          loadMoreProducts={
            productsInfinite.hasNextPage && !productsInfinite.isFetchingNextPage
              ? () => void productsInfinite.fetchNextPage()
              : undefined
          }
          hasMoreServices={servicesInfinite.hasNextPage}
          hasMoreProducts={productsInfinite.hasNextPage}
          isLoadingServices={servicesInfinite.isLoading}
          isLoadingProducts={productsInfinite.isLoading}
          isLoadingMoreServices={servicesInfinite.isFetchingNextPage}
          isLoadingMoreProducts={productsInfinite.isFetchingNextPage}
          catalogueLoadError={catalogueLoadError}
          onRetryCatalogue={handleRetryCatalogue}
          onShare={handleShare}
          workspaceActions={workspaceActions}
        />
      )}
    </BusinessPublicPageRoot>
  );
}

type PageBodyProps = Readonly<{
  business: BusinessPublic;
  slug: string;
  showChrome: boolean;
  services: Service[];
  productsList: Product[];
  formatCategory: (category: string) => string;
  loadMoreServices?: () => void;
  loadMoreProducts?: () => void;
  hasMoreServices?: boolean;
  hasMoreProducts?: boolean;
  isLoadingServices?: boolean;
  isLoadingProducts?: boolean;
  isLoadingMoreServices?: boolean;
  isLoadingMoreProducts?: boolean;
  catalogueLoadError?: boolean;
  onRetryCatalogue?: () => void;
  onShare: () => void;
  workspaceActions?: ReactNode;
}>;

function ReadOnlyBusinessPageBody({
  business,
  slug,
  showChrome,
  services,
  productsList,
  formatCategory,
  loadMoreServices,
  loadMoreProducts,
  hasMoreServices,
  hasMoreProducts,
  isLoadingServices,
  isLoadingProducts,
  isLoadingMoreServices,
  isLoadingMoreProducts,
  catalogueLoadError,
  onRetryCatalogue,
  onShare,
  workspaceActions,
}: PageBodyProps) {
  return (
    <>
      <div className={showChrome ? "pt-16" : undefined}>
        <BusinessProfileBanner banner={business.banner} />
        <main className={pageMainClassName(false)}>
          <BusinessProfileCard
            business={business}
            slug={slug}
            onShare={onShare}
            showShare={workspaceActions == null}
            extraActions={
              workspaceActions ?? (
                <ReportBusinessProfileButton businessSlug={slug} />
              )
            }
          />
          <BusinessLocationExperienceSection
            business={business}
            slug={slug}
          />
          <BusinessCatalogueSection
            businessId={business.id}
            slug={slug}
            business={business}
            services={services}
            products={productsList}
            formatCategory={formatCategory}
            loadMoreServices={loadMoreServices}
            loadMoreProducts={loadMoreProducts}
            hasMoreServices={hasMoreServices}
            hasMoreProducts={hasMoreProducts}
            isLoadingServices={isLoadingServices}
            isLoadingProducts={isLoadingProducts}
            isLoadingMoreServices={isLoadingMoreServices}
            isLoadingMoreProducts={isLoadingMoreProducts}
            catalogueLoadError={catalogueLoadError}
            onRetryCatalogue={onRetryCatalogue}
          />
        </main>
      </div>
    </>
  );
}

function BusinessPublicPageRoot({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full flex-col bg-brand-bg font-sans">
      {children}
    </div>
  );
}
