"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { UserMinus } from "lucide-react";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { replaceBrowserUrl } from "@/shared/lib/replace-browser-url";
import { setsEqualStrings } from "@/shared/lib/sync-consumer-saved-set";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { useBusinessFollows } from "@/domains/business/hooks/use-business-follows";
import { useResolvedFollowedBusinesses } from "@/domains/business/hooks/use-resolved-followed-businesses";
import { usePruneStaleFollows } from "@/domains/business/hooks/use-prune-stale-follows";
import {
  ConsumerSavedEmptyPage,
  ConsumerSavedEmptyState,
} from "@/domains/business/components/consumer-saved-empty-state";
import { CatalogSearchBusinessCard } from "@/domains/business/components/catalog-search-business-card";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import {
  CatalogSearchToolbar,
  type CatalogResultSort,
} from "@/domains/business/components/catalog-search-toolbar";
import { CatalogResultGridSkeleton } from "@/domains/business/components/catalog-search-card-skeleton";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { AppLogo } from "@/shared/components/app-logo";
import {
  useCatalogMobileToolbarSlot,
  useHomeMobileChromeMenu,
} from "@/domains/marketing/components/home-mobile-chrome-context";
import {
  CATALOG_LCP_FETCH_PRIORITY_INDEX,
  CATALOG_SEARCH_BUSINESS_GRID_CLASS,
  CATALOG_SEARCH_GRID_CELL_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import type {
  BusinessPublic,
  CatalogSearchBusinessHit,
} from "@/domains/business/schemas";

type FollowingSort = CatalogResultSort;
const FOLLOWING_SORTS = ["newest", "highest", "lowest"] as const satisfies readonly FollowingSort[];

function parseFollowingSortParam(value: string | null): FollowingSort {
  if (value && (FOLLOWING_SORTS as readonly string[]).includes(value)) {
    return value as FollowingSort;
  }
  return "newest";
}

function getInitialFollowingSearchState(): {
  searchQuery: string;
  sort: FollowingSort;
} {
  if (typeof window === "undefined") {
    return { searchQuery: "", sort: "newest" };
  }

  const params = new URLSearchParams(window.location.search);
  return {
    searchQuery: params.get("q") ?? "",
    sort: parseFollowingSortParam(params.get("sort")),
  };
}

function buildFollowingSearchQuery({
  searchQuery,
  sort,
}: {
  searchQuery: string;
  sort: FollowingSort;
}): string {
  const nextParams = new URLSearchParams();
  if (searchQuery.trim().length > 0) {
    nextParams.set("q", searchQuery);
  }
  if (sort !== "newest") {
    nextParams.set("sort", sort);
  }
  return nextParams.toString();
}

type ResolvedFollowingItem = Readonly<{
  slug: string;
  business: BusinessPublic | null;
  isLoading: boolean;
  isError: boolean;
  isNotFound: boolean;
}>;

type ConsumerFollowingPageClientProps = Readonly<{
  initialFollowedSlugs?: readonly string[];
  initialBusinessesBySlug?: Readonly<Record<string, BusinessPublic>>;
}>;

function useHasHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function ConsumerFollowingPageClient({
  initialFollowedSlugs = [],
  initialBusinessesBySlug = {},
}: ConsumerFollowingPageClientProps) {
  const t = useTranslations("dashboard.consumer.following");
  const tBusiness = useTranslations("business");
  const router = useRouter();
  const access = useConsumerAccess();
  const hasHydrated = useHasHydrated();
  const { followedSlugs: storedFollowedSlugs, toggleFollow } = useBusinessFollows();
  // After hydration, client store is authoritative — including empty.
  const followedSlugs = useMemo(
    () => (hasHydrated ? storedFollowedSlugs : [...initialFollowedSlugs]),
    [hasHydrated, initialFollowedSlugs, storedFollowedSlugs],
  );
  const canResolveFollows = access.canFollowBusiness;
  const { items, isLoading, staleSlugs } = useResolvedFollowedBusinesses(
    canResolveFollows ? followedSlugs : [],
    initialBusinessesBySlug,
  );
  usePruneStaleFollows(followedSlugs, canResolveFollows, items);

  useEffect(() => {
    if (!hasHydrated) return;
    if (!setsEqualStrings(storedFollowedSlugs, initialFollowedSlugs)) {
      router.refresh();
    }
  }, [
    hasHydrated,
    initialFollowedSlugs,
    router,
    storedFollowedSlugs,
  ]);

  const [searchQuery, setSearchQuery] = useState(
    () => getInitialFollowingSearchState().searchQuery,
  );
  const [sort, setSort] = useState<FollowingSort>(
    () => getInitialFollowingSearchState().sort,
  );
  const followedOrderBySlug = useMemo(() => {
    const indexBySlug = new Map<string, number>();
    followedSlugs.forEach((slug, index) => {
      indexBySlug.set(slug, index);
    });
    return indexBySlug;
  }, [followedSlugs]);

  const handleUnfollow = useCallback(
    (slug: string) => {
      toggleFollow(slug);
    },
    [toggleFollow],
  );

  const clearFilters = useCallback(() => {
    setSearchQuery("");
    setSort("newest");
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const nextQuery = buildFollowingSearchQuery({ searchQuery, sort });
    replaceBrowserUrl(nextQuery);
  }, [searchQuery, sort]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const syncFromUrl = () => {
      const nextState = getInitialFollowingSearchState();
      setSearchQuery(nextState.searchQuery);
      setSort(nextState.sort);
    };

    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const hasActiveSearchOrFilters =
    searchQuery.trim().length > 0 || sort !== "newest";

  const homeMobileMenu = useHomeMobileChromeMenu();

  const catalogToolbarProps = useMemo(() => {
    const labels = {
      newest: tBusiness("reviews.sortNewest"),
      highest: tBusiness("reviews.sortHighest"),
      lowest: tBusiness("reviews.sortLowest"),
    };

    return {
      input: searchQuery,
      onInputChange: setSearchQuery,
      searchLabel: t("searchLabel"),
      searchPlaceholder: t("searchPlaceholder"),
      sort,
      onSortChange: setSort,
      sortAriaLabel: tBusiness("reviews.sortLabel"),
      sortLabels: labels,
      onClearAll: clearFilters,
      clearAllLabel: t("clearFiltersAll"),
      clearShortLabel: t("clearFilters"),
      hasActiveSearchOrFilters,
      showKindToggle: false as const,
    };
  }, [
    clearFilters,
    hasActiveSearchOrFilters,
    searchQuery,
    sort,
    t,
    tBusiness,
  ]);

  const mobileToolbar = useMemo(
    () => (
      <CatalogSearchToolbar
        {...catalogToolbarProps}
        inputId="following-search-mobile"
        variant="unified"
        leadingSlot={
          <AppLogo
            showLabel={false}
            className="shrink-0"
            iconWrapperClassName="flex size-8 items-center justify-center"
          />
        }
        trailingSlot={homeMobileMenu}
      />
    ),
    [catalogToolbarProps, homeMobileMenu],
  );

  useCatalogMobileToolbarSlot(mobileToolbar);

  const filtersPanel = (
    <div className="hidden lg:block">
      <CatalogSearchToolbar
        {...catalogToolbarProps}
        inputId="following-search"
      />
    </div>
  );

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const searchedItems = items.filter((item) => {
      if (!item.business) return query.length === 0;
      if (query.length === 0) return true;

      const haystack = [
        item.slug,
        item.business.name,
        item.business.category,
        item.business.address,
      ];
      return haystack.some((value) => value.toLowerCase().includes(query));
    });

    if (sort === "newest") {
      return [...searchedItems].sort((a, b) =>
        compareFollowingByAddedOrder(a, b, followedOrderBySlug),
      );
    }

    return [...searchedItems].sort((a, b) =>
      compareFollowingByRating(
        a,
        b,
        sort === "highest" ? "desc" : "asc",
        followedOrderBySlug,
      ),
    );
  }, [followedOrderBySlug, items, searchQuery, sort]);

  const firstBusinessCardIndex = useMemo(
    () => filteredItems.findIndex((item) => item.business != null),
    [filteredItems],
  );
  const lcpCardIndex =
    firstBusinessCardIndex === -1
      ? CATALOG_LCP_FETCH_PRIORITY_INDEX
      : firstBusinessCardIndex;

  const hasPrefetchedBusinesses =
    Object.keys(initialBusinessesBySlug).length > 0;
  const showResolveSkeleton =
    isLoading && followedSlugs.length > 0 && !hasPrefetchedBusinesses;

  if (access.isLoading) {
    return (
      <div className="w-full">
        <CatalogResultGridSkeleton kind="businesses" count={6} />
      </div>
    );
  }

  if (access.isGuest) {
    return (
      <ConsumerSavedEmptyPage>
        <ConsumerSavedEmptyState
          title={t("emptyGuestTitle")}
          description={t("emptyGuestDescription")}
          signInLabel={t("signInCta")}
        />
      </ConsumerSavedEmptyPage>
    );
  }

  if (!access.canFollowBusiness) {
    return (
      <ConsumerSavedEmptyPage>
        <ConsumerSavedEmptyState
          title={t("notAvailableTitle")}
          description={t("notAvailableDescription")}
        />
      </ConsumerSavedEmptyPage>
    );
  }

  return (
    <div className="w-full space-y-4 lg:space-y-6">
      {followedSlugs.length === 0 ? (
        <ConsumerSavedEmptyPage>
          <ConsumerSavedEmptyState
            title={t("emptyTitle")}
            description={t("emptyDescription")}
            action={
              <Button variant="outline" asChild>
                <Link href="/">{t("browseCta")}</Link>
              </Button>
            }
          />
        </ConsumerSavedEmptyPage>
      ) : showResolveSkeleton ? (
        <>
          {filtersPanel}
          <CatalogResultGridSkeleton kind="businesses" count={6} />
        </>
      ) : followedSlugs.length > 0 &&
        staleSlugs.length > 0 &&
        !isLoading ? (
        <>
          {filtersPanel}
          <CatalogResultGridSkeleton kind="businesses" count={6} />
        </>
      ) : items.length === 0 ? (
        <ConsumerSavedEmptyPage>
          <ConsumerSavedEmptyState
            title={t("emptyTitle")}
            description={t("emptyDescription")}
            action={
              <Button variant="outline" asChild>
                <Link href="/">{t("browseCta")}</Link>
              </Button>
            }
          />
        </ConsumerSavedEmptyPage>
      ) : (
        <>
          {filtersPanel}

          {filteredItems.length === 0 ? (
            <div className="flex w-full justify-center py-8">
              <ConsumerSavedEmptyState
                title={t("filteredEmptyTitle")}
                description={t("filteredEmptyDescription")}
              />
            </div>
          ) : (
            <ul className={CATALOG_SEARCH_BUSINESS_GRID_CLASS}>
              {filteredItems.map((item, index) => (
                <li key={item.slug} className={CATALOG_SEARCH_GRID_CELL_CLASS}>
                  {item.business ? (
                    <CatalogSearchBusinessCard
                      business={toCatalogSearchBusinessHit(item.business)}
                      priority={index === lcpCardIndex}
                      fetchPriority={index === lcpCardIndex ? "high" : undefined}
                      follow={{
                        isFollowing: true,
                        onToggle: () => handleUnfollow(item.slug),
                      }}
                    />
                  ) : item.isLoading ? (
                    <FollowRowSkeleton />
                  ) : (
                    <ConsumerFollowedBusinessUnresolvedRow
                      slug={item.slug}
                      label={
                        item.isError
                          ? t("unresolvedBusinessError")
                          : item.isNotFound
                            ? t("unresolvedBusinessNotFound")
                            : t("unresolvedBusiness")
                      }
                      onUnfollow={() => handleUnfollow(item.slug)}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function compareFollowingByAddedOrder(
  a: ResolvedFollowingItem,
  b: ResolvedFollowingItem,
  followedOrderBySlug: ReadonlyMap<string, number>,
): number {
  const aOrder = followedOrderBySlug.get(a.slug) ?? -1;
  const bOrder = followedOrderBySlug.get(b.slug) ?? -1;
  return bOrder - aOrder;
}

function compareFollowingByRating(
  a: ResolvedFollowingItem,
  b: ResolvedFollowingItem,
  order: "asc" | "desc",
  followedOrderBySlug: ReadonlyMap<string, number>,
): number {
  const aRating = getFollowingRatingValue(a);
  const bRating = getFollowingRatingValue(b);

  if (aRating === null && bRating === null) {
    return compareFollowingByAddedOrder(a, b, followedOrderBySlug);
  }

  if (aRating === null) return 1;
  if (bRating === null) return -1;

  const ratingDelta = order === "desc" ? bRating - aRating : aRating - bRating;
  if (ratingDelta !== 0) return ratingDelta;

  return compareFollowingByAddedOrder(a, b, followedOrderBySlug);
}

function getFollowingRatingValue(item: ResolvedFollowingItem): number | null {
  if (!item.business) return null;
  const averageRating = getBusinessAverageRating(item.business);
  const reviewCount = getBusinessReviewCount(item.business);
  if (averageRating === null || reviewCount <= 0) return null;
  return averageRating;
}

function toCatalogSearchBusinessHit(
  business: BusinessPublic,
): CatalogSearchBusinessHit {
  const averageRating = getBusinessAverageRating(business);
  const reviewCount = getBusinessReviewCount(business);

  return {
    ...business,
    averageRating,
    reviewCount,
  };
}

function getBusinessAverageRating(business: BusinessPublic): number | null {
  const maybeRating = (
    business as BusinessPublic & { averageRating?: unknown }
  ).averageRating;
  return typeof maybeRating === "number" && Number.isFinite(maybeRating)
    ? maybeRating
    : null;
}

function getBusinessReviewCount(business: BusinessPublic): number {
  const maybeReviewCount = (
    business as BusinessPublic & { reviewCount?: unknown }
  ).reviewCount;
  return typeof maybeReviewCount === "number" &&
    Number.isFinite(maybeReviewCount) &&
    maybeReviewCount > 0
    ? Math.floor(maybeReviewCount)
    : 0;
}

function FollowRowSkeleton() {
  return (
    <div className="flex gap-4 rounded-xl border border-border/60 bg-card p-4 shadow-sm">
      <Skeleton className="h-20 w-28 shrink-0 rounded-lg" />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-24" />
      </div>
      <Skeleton className="h-9 w-24 shrink-0 rounded-md" />
    </div>
  );
}

function ConsumerFollowedBusinessUnresolvedRow({
  slug,
  label,
  onUnfollow,
}: Readonly<{
  slug: string;
  label: string;
  onUnfollow: () => void;
}>) {
  const t = useTranslations("dashboard.consumer");

  return (
    <div className="flex gap-4 rounded-xl border border-border/60 bg-card p-4 shadow-sm">
      <CatalogMediaPlaceholder
        variant="business"
        className="h-20 w-28 shrink-0 rounded-lg [&_svg]:size-9"
      />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
        <p className="truncate font-semibold text-foreground">{label}</p>
        <p className="truncate text-sm text-muted-foreground">{slug}</p>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="shrink-0 gap-1.5"
        onClick={onUnfollow}
      >
        <UserMinus className="h-4 w-4" aria-hidden />
        {t("unfollow")}
      </Button>
    </div>
  );
}
