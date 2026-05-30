"use client";

import type { ReactNode } from "react";
import { useCallback } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { useCreateOrOpenConversation } from "@/domains/chat/mutations";
import { ChatApiError } from "@/domains/chat/queries/api-client";
import { NO_BUSINESS_OWNER_ERROR } from "@/domains/chat/schemas";
import { useOptimisticBusinessFollow } from "@/domains/business/hooks/use-optimistic-business-follow";
import { useClientFavorites } from "@/domains/business/hooks/use-client-favorites";
import { useClientRequests } from "@/domains/business/hooks/use-client-requests";
import { catalogItemStorageKey, parseCatalogItemStorageKey } from "@/domains/business/catalog-item-storage-key";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { Button } from "@/shared/components/ui/button";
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
    ssr: false,
    loading: () => <BusinessPublicPageSkeleton showChrome={false} />,
  },
);

export type BusinessPublicPageContentProps = Readonly<{
  slug: string;
  embedded?: boolean;
  editable?: boolean;
  /** Editor UI without persisting changes (shared demo preview). */
  previewOnly?: boolean;
}>;

export function BusinessPublicPageContent({
  slug,
  embedded = false,
  editable = false,
  previewOnly = false,
}: BusinessPublicPageContentProps) {
  const t = useTranslations("business");
  const router = useRouter();
  const access = useConsumerAccess();
  const createConversation = useCreateOrOpenConversation();
  const clientFavorites = useClientFavorites();
  const clientRequests = useClientRequests();
  const { data: business, isLoading, error } = useBusinessBySlug(slug);
  const {
    isFollowing: businessIsFollowing,
    followersCount,
    isFollowersCountPending,
    toggleFollow: toggleBusinessFollow,
    isTogglePending: isFollowTogglePending,
  } = useOptimisticBusinessFollow({
    businessId: business?.id,
    slug: business?.slug,
    canFollow: access.canFollowBusiness,
    enabled: Boolean(business && access.canFollowBusiness && !access.isGuest),
  });

  const servicesAll = useServicesByBusinessId(business?.id);
  const productsAll = useProductsByBusinessId(business?.id);
  const servicesInfinite = useInfiniteServicesByBusinessId(business?.id, {
    enabled: !editable,
  });
  const productsInfinite = useInfiniteProductsByBusinessId(business?.id, {
    enabled: !editable,
  });

  const services = editable
    ? (servicesAll.data ?? [])
    : (servicesInfinite.data?.pages.flat() ?? []);
  const productsList = editable
    ? (productsAll.data ?? [])
    : (productsInfinite.data?.pages.flat() ?? []);

  const selectionCount = clientFavorites.itemKeys.length;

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
    if (!access.canFollowBusiness) {
      toast.error(t("toast.followNotAllowed"));
      return;
    }
    toggleBusinessFollow();
  }, [
    access.canFollowBusiness,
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
    createConversation.mutate(
      { businessId: business.id },
      {
        onSuccess: () => {
          router.push(`/requests?business=${business.id}`);
        },
        onError: (error) => {
          if (
            error instanceof ChatApiError &&
            error.code === NO_BUSINESS_OWNER_ERROR
          ) {
            toast.error(t("toast.messageNoOwner"));
            return;
          }
          toast.error(t("toast.messageOpenError"));
        },
      },
    );
  }, [
    access.canAccessMessages,
    access.isGuest,
    business,
    clientRequests.itemKeys,
    createConversation,
    router,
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
      if (clientFavorites.isFavorite(entry)) {
        clientFavorites.removeFromFavorites(entry);
        toast.success(t("catalogue.removedFromFavorites"));
        return;
      }
      clientFavorites.addToFavorites(entry);
      toast.success(t("catalogue.addedToFavorites"));
    },
    [access.canAddToFavorites, access.isGuest, clientFavorites, t],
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
    [access.canAddToRequest, access.isGuest, clientRequests, router, t],
  );

  const handleHeaderFavoritesClick = useCallback(() => {
    if (selectionCount === 0) {
      toast.info(t("selection.favoritesEmpty"));
      return;
    }
    router.push("/favorites");
  }, [router, selectionCount, t]);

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
          favoritesCount={selectionCount}
          onFavoritesClick={handleHeaderFavoritesClick}
          account={<BusinessPublicHeaderAccount />}
        />
      ) : null}

      {isLoading ? (
        <BusinessPublicPageSkeleton showChrome={showChrome} />
      ) : error || !business ? (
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
          isFollowing={businessIsFollowing}
          followersCount={followersCount}
          isFollowersCountPending={isFollowersCountPending}
          isFollowPending={isFollowTogglePending}
          showMessage={access.canAccessMessages || access.isGuest}
          onFollow={handleFollow}
          onMessage={handleMessage}
          onShare={handleShare}
          onAddToFavorites={
            access.canAddToFavorites ? handleAddToFavorites : undefined
          }
          onAddToRequest={
            access.canAddToRequest ? handleAddToRequest : undefined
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
  isFollowing,
  followersCount,
  isFollowersCountPending,
  isFollowPending,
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
            showMessage={showMessage}
            onMessage={onMessage}
            onShare={onShare}
          />
          <BusinessLocationExperienceSection
            business={business}
            slug={slug}
            services={services}
            products={productsList}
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
