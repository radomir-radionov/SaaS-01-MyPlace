"use client";

import type { ReactNode } from "react";
import { useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { useGuestConsumerSavedStateCleanup } from "@/domains/auth/hooks/use-guest-consumer-saved-state-cleanup";
import { useOptimisticBusinessFollow } from "@/domains/business/hooks/use-optimistic-business-follow";
import { useClientFavorites } from "@/domains/business/hooks/use-client-favorites";
import { useClientRequests } from "@/domains/business/hooks/use-client-requests";
import { useOwnedBusinesses } from "@/domains/business/hooks/use-owned-businesses";
import {
  isOwnBusinessId,
  isOwnCatalogItem,
} from "@/domains/business/lib/consumer-ownership";
import { catalogItemStorageKey, parseCatalogItemStorageKey } from "@/domains/business/catalog-item-storage-key";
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
import { UNCATEGORIZED } from "@/domains/business/components/business-catalogue-utils";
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
  initialBusiness?: BusinessPublic;
  initialServices?: Service[];
  initialProducts?: Product[];
}>;

export function BusinessPublicPageContent({
  slug,
  embedded = false,
  editable = false,
  previewOnly = false,
  initialBusiness,
  initialServices,
  initialProducts,
}: BusinessPublicPageContentProps) {
  const t = useTranslations("business");
  const tRetry = useTranslations("errorPage");
  const router = useRouter();
  const access = useConsumerAccess();
  useGuestConsumerSavedStateCleanup();
  const { businessIds: ownedBusinessIds } = useOwnedBusinesses();
  const clientFavorites = useClientFavorites();
  const clientRequests = useClientRequests();
  const { data: business, isLoading, error } = useBusinessBySlug(slug, {
    initialData: initialBusiness,
  });
  const isOwnListing =
    business != null && isOwnBusinessId(ownedBusinessIds, business.id);
  const canFollowThisBusiness = access.canFollowBusiness && !isOwnListing;
  const canFavoriteThisBusiness = access.canAddToFavorites && !isOwnListing;
  const canRequestFromThisBusiness = access.canAddToRequest && !isOwnListing;
  const {
    isFollowing: businessIsFollowing,
    followersCount,
    isFollowersCountPending,
    toggleFollow: toggleBusinessFollow,
    isTogglePending: isFollowTogglePending,
  } = useOptimisticBusinessFollow({
    businessId: business?.id,
    slug: business?.slug,
    canFollow: canFollowThisBusiness,
    enabled: Boolean(business && canFollowThisBusiness && !access.isGuest),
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

  const selectionCount =
    !access.isLoading && access.canAddToFavorites
      ? clientFavorites.itemKeys.length
      : 0;

  const formatCategory = useCallback(
    (c: string) => (c === UNCATEGORIZED ? t("otherCategory") : c),
    [t],
  );

  const notifyComingSoon = useCallback(() => {
    toast.info(t("comingSoon"));
  }, [t]);

  const handleFollow = useCallback(() => {
    if (!business) return;
    if (access.isGuest) {
      toast.error(t("toast.followSignInRequired"), {
        action: {
          label: t("toast.followSignInCta"),
          onClick: () => router.push("/sign-in"),
        },
      });
      return;
    }
    if (!canFollowThisBusiness) {
      if (isOwnListing) {
        toast.error(t("toast.ownListingActionNotAllowed"));
      } else {
        toast.error(t("toast.followNotAllowed"));
      }
      return;
    }
    toggleBusinessFollow();
  }, [
    canFollowThisBusiness,
    isOwnListing,
    access.isGuest,
    business,
    router,
    t,
    toggleBusinessFollow,
  ]);

  const handleMessage = useCallback(() => {
    if (!business) return;
    if (access.isGuest) {
      toast.error(t("toast.messageSignInRequired"), {
        action: {
          label: t("toast.messageSignInCta"),
          onClick: () => router.push("/sign-in"),
        },
      });
      return;
    }
    if (!access.canAccessMessages) {
      toast.error(t("toast.messageNotAllowed"));
      return;
    }
    const matchingRequestKey = clientRequests.itemKeys.find(
      (key) => parseCatalogItemStorageKey(key)?.businessId === business.id,
    );
    if (matchingRequestKey) {
      router.push(
        `/requests?item=${encodeURIComponent(matchingRequestKey)}`,
      );
      return;
    }

    const firstRequestableItem =
      services[0] != null
        ? ({ kind: "service", item: services[0] } as const)
        : productsList[0] != null
          ? ({ kind: "product", item: productsList[0] } as const)
          : null;

    if (!firstRequestableItem) {
      toast.error(t("toast.messageOpenError"));
      return;
    }

    clientRequests.addToRequest(firstRequestableItem);
    const seededRequestKey = catalogItemStorageKey(firstRequestableItem);
    router.push(`/requests?item=${encodeURIComponent(seededRequestKey)}`);
  }, [
    access.canAccessMessages,
    access.isGuest,
    business,
    clientRequests,
    productsList,
    router,
    services,
    t,
  ]);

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

  const handleAddToFavorites = useCallback(
    (entry: CatalogueItem) => {
      if (!access.canAddToFavorites) {
        if (access.isGuest) {
          toast.error(t("toast.favoritesSignInRequired"));
        } else {
          toast.error(t("toast.favoritesNotAllowed"));
        }
        return;
      }
      if (isOwnCatalogItem(ownedBusinessIds, entry)) {
        toast.error(t("toast.ownListingActionNotAllowed"));
        return;
      }
      if (clientFavorites.isFavorite(entry)) {
        clientFavorites.removeFromFavorites(entry);
        return;
      }
      clientFavorites.addToFavorites(entry);
    },
    [access.canAddToFavorites, access.isGuest, clientFavorites, ownedBusinessIds, t],
  );

  const handleAddToRequest = useCallback(
    (entry: CatalogueItem) => {
      if (!access.canAddToRequest) {
        if (access.isGuest) {
          toast.error(t("toast.requestSignInRequired"));
        } else {
          toast.error(t("toast.requestNotAllowed"));
        }
        return;
      }
      if (isOwnCatalogItem(ownedBusinessIds, entry)) {
        toast.error(t("toast.ownListingActionNotAllowed"));
        return;
      }
      if (clientRequests.isInRequest(entry)) {
        clientRequests.removeFromRequest(entry);
        toast.success(t("catalogue.removedFromRequest"));
        return;
      }
      clientRequests.addToRequest(entry);
      toast.success(t("catalogue.addedToRequest"));
      router.push(
        `/requests?item=${encodeURIComponent(catalogItemStorageKey(entry))}`,
      );
    },
    [access.canAddToRequest, access.isGuest, clientRequests, ownedBusinessIds, router, t],
  );

  const handleHeaderFavoritesClick = useCallback(() => {
    if (selectionCount === 0) {
      toast.info(t("selection.favoritesEmpty"));
      return;
    }
    router.push("/favorites");
  }, [router, selectionCount, t]);

  const showChrome = !embedded && !editable;

  const showHeaderFavorites = !access.isLoading && access.canAddToFavorites;

  const editableBodyProps: BusinessEditablePageBodyProps | null =
    business && editable
      ? {
          business,
          slug,
          showChrome,
          services,
          productsList,
          formatCategory,
          isFollowing: businessIsFollowing,
          showMessage: access.canAccessMessages || access.isGuest,
          onFollow: notifyComingSoon,
          onMessage: handleMessage,
          onShare: handleShare,
          previewOnly,
        }
      : null;

  return (
    <BusinessPublicPageRoot>
      {showChrome ? (
        <BusinessPublicChrome
          showBack
          favoritesCount={showHeaderFavorites ? selectionCount : undefined}
          onFavoritesClick={
            showHeaderFavorites ? handleHeaderFavoritesClick : undefined
          }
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
          isFollowing={businessIsFollowing}
          followersCount={followersCount}
          isFollowersCountPending={isFollowersCountPending}
          isFollowPending={isFollowTogglePending}
          showFollow={canFollowThisBusiness}
          showMessage={access.canAccessMessages || access.isGuest}
          onFollow={handleFollow}
          onMessage={handleMessage}
          onShare={handleShare}
          onAddToFavorites={
            canFavoriteThisBusiness ? handleAddToFavorites : undefined
          }
          onAddToRequest={
            canRequestFromThisBusiness ? handleAddToRequest : undefined
          }
          isFavorite={clientFavorites.isFavorite}
          isInRequest={clientRequests.isInRequest}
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
  isFollowing,
  followersCount,
  isFollowersCountPending,
  isFollowPending,
  showFollow,
  showMessage,
  onFollow,
  onMessage,
  onShare,
  onAddToFavorites,
  onAddToRequest,
  isFavorite,
  isInRequest,
}: PageBodyProps & {
  isFollowing: boolean;
  followersCount: number;
  isFollowersCountPending: boolean;
  isFollowPending: boolean;
  showFollow: boolean;
  showMessage: boolean;
  onFollow: () => void;
  onMessage: () => void;
  onShare: () => void;
  onAddToFavorites?: (entry: CatalogueItem) => void;
  onAddToRequest?: (entry: CatalogueItem) => void;
  isFavorite: (entry: CatalogueItem) => boolean;
  isInRequest: (entry: CatalogueItem) => boolean;
}) {
  return (
    <>
      <div className={showChrome ? "pt-16" : undefined}>
        <BusinessProfileBanner banner={business.banner} />
        <main className={pageMainClassName(false)}>
          <BusinessProfileCard
            business={business}
            slug={slug}
            onFollow={onFollow}
            isFollowing={isFollowing}
            isFollowPending={isFollowPending}
            followersCount={followersCount}
            isFollowersCountPending={isFollowersCountPending}
            showFollow={showFollow}
            showMessage={showMessage}
            onMessage={onMessage}
            onShare={onShare}
            extraActions={<ReportBusinessProfileButton businessSlug={slug} />}
          />
          <BusinessLocationExperienceSection
            business={business}
            slug={slug}
          />
          <BusinessCatalogueSection
            businessId={business.id}
            slug={slug}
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
            onAddToFavorites={onAddToFavorites}
            onAddToRequest={onAddToRequest}
            isFavorite={isFavorite}
            isInRequest={isInRequest}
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
