"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ArrowUpDown, Search, UserMinus } from "lucide-react";
import { Link, useRouter } from "@/shared/i18n/navigation";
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
import { CatalogClearButton } from "@/domains/business/components/catalog-clear-button";
import { CatalogResultGridSkeleton } from "@/domains/business/components/catalog-search-card-skeleton";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Skeleton } from "@/shared/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import {
  CATALOG_SEARCH_BUSINESS_GRID_CLASS,
  CATALOG_SEARCH_GRID_CELL_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import type {
  BusinessPublic,
  CatalogSearchBusinessHit,
} from "@/domains/business/schemas";

type FollowingSort = "newest" | "highest" | "lowest";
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

type ResolvedFollowingItem = Readonly<{
  slug: string;
  business: BusinessPublic | null;
  isLoading: boolean;
  isError: boolean;
  isNotFound: boolean;
}>;

export function ConsumerFollowingPageClient() {
  const t = useTranslations("dashboard.consumer.following");
  const tBusiness = useTranslations("business");
  const router = useRouter();
  const access = useConsumerAccess();
  const { followedSlugs, toggleFollow } = useBusinessFollows();
  const canResolveFollows = access.canFollowBusiness;
  const { items, isLoading } = useResolvedFollowedBusinesses(
    canResolveFollows ? followedSlugs : [],
  );
  usePruneStaleFollows(followedSlugs, canResolveFollows);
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
      toast.success(tBusiness("toast.followRemoved"));
    },
    [toggleFollow, tBusiness],
  );

  const clearFilters = useCallback(() => {
    setSearchQuery("");
    setSort("newest");
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const currentParams = new URLSearchParams(window.location.search);
    const nextParams = new URLSearchParams(currentParams.toString());
    if (searchQuery.trim().length > 0) {
      nextParams.set("q", searchQuery);
    } else {
      nextParams.delete("q");
    }

    if (sort !== "newest") {
      nextParams.set("sort", sort);
    } else {
      nextParams.delete("sort");
    }

    const currentQuery = currentParams.toString();
    const nextQuery = nextParams.toString();
    if (currentQuery === nextQuery) return;

    router.replace(nextQuery.length > 0 ? `/following?${nextQuery}` : "/following", {
      scroll: false,
    });
  }, [router, searchQuery, sort]);

  const hasFilters = searchQuery.trim().length > 0 || sort !== "newest";
  const filtersPanel = (
    <div className="flex w-full min-w-0 flex-col gap-2 rounded-lg border border-border bg-card p-2.5 shadow-xs">
      <div className="flex min-w-0 items-center gap-2">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">{t("searchLabel")}</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id="following-search"
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={t("searchPlaceholder")}
            className="h-9 w-full border-0 bg-transparent pl-9 pr-2 shadow-none focus-visible:ring-0"
          />
        </label>
        {hasFilters ? (
          <CatalogClearButton
            onClick={clearFilters}
            ariaLabel={t("clearFiltersAll")}
            label={t("clearFilters")}
          />
        ) : null}
      </div>
      <div className="flex min-w-0 items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-10 w-10"
              aria-label={tBusiness("reviews.sortLabel")}
            >
              <ArrowUpDown className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[11rem]">
            <DropdownMenuRadioGroup
              value={sort}
              onValueChange={(value) => setSort(value as FollowingSort)}
            >
              <DropdownMenuRadioItem value="newest">
                {tBusiness("reviews.sortNewest")}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="highest">
                {tBusiness("reviews.sortHighest")}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="lowest">
                {tBusiness("reviews.sortLowest")}
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const searchedItems = items.filter((item) => {
      if (query.length === 0) return true;

      const haystack = [
        item.slug,
        item.business?.name ?? "",
        item.business?.category ?? "",
        item.business?.address ?? "",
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
    <div className="w-full space-y-6">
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
      ) : isLoading ? (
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
                action={
                  <CatalogClearButton
                    onClick={clearFilters}
                    ariaLabel={t("clearFiltersAll")}
                    label={t("clearFilters")}
                    alwaysShowLabel
                  />
                }
              />
            </div>
          ) : (
            <ul className={CATALOG_SEARCH_BUSINESS_GRID_CLASS}>
              {filteredItems.map((item) => (
                <li key={item.slug} className={CATALOG_SEARCH_GRID_CELL_CLASS}>
                  {item.business ? (
                    <CatalogSearchBusinessCard
                      business={toCatalogSearchBusinessHit(item.business)}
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
                      label={t("unresolvedBusiness")}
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
