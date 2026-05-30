"use client";

import { useCallback, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Loader2, UserMinus } from "lucide-react";
import { Link } from "@/shared/i18n/navigation";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { useBusinessFollows } from "@/domains/business/hooks/use-business-follows";
import { useResolvedFollowedBusinesses } from "@/domains/business/hooks/use-resolved-followed-businesses";
import { usePruneStaleFollows } from "@/domains/business/hooks/use-prune-stale-follows";
import { ConsumerSavedEmptyState } from "@/domains/business/components/consumer-saved-empty-state";
import { CatalogSearchBusinessCard } from "@/domains/business/components/catalog-search-business-card";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { CatalogClearButton } from "@/domains/business/components/catalog-clear-button";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Skeleton } from "@/shared/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import {
  CATALOG_SEARCH_BUSINESS_GRID_CLASS,
  CATALOG_SEARCH_GRID_CELL_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import type {
  BusinessPublic,
  CatalogSearchBusinessHit,
} from "@/domains/business/schemas";

type FollowingRatingFilter = "all" | "4plus" | "3plus" | "2plus" | "noRating";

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
  const access = useConsumerAccess();
  const { followedSlugs, toggleFollow } = useBusinessFollows();
  const canResolveFollows = access.canFollowBusiness;
  const { items, isLoading } = useResolvedFollowedBusinesses(
    canResolveFollows ? followedSlugs : [],
  );
  usePruneStaleFollows(followedSlugs, canResolveFollows);
  const [searchQuery, setSearchQuery] = useState("");
  const [ratingFilter, setRatingFilter] = useState<FollowingRatingFilter>("all");

  const handleUnfollow = useCallback(
    (slug: string) => {
      toggleFollow(slug);
      toast.success(tBusiness("toast.followRemoved"));
    },
    [toggleFollow, tBusiness],
  );

  const clearFilters = useCallback(() => {
    setSearchQuery("");
    setRatingFilter("all");
  }, []);

  const hasFilters = searchQuery.trim().length > 0 || ratingFilter !== "all";

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return items.filter((item) => {
      if (!matchesFollowingRatingFilter(item, ratingFilter)) return false;
      if (query.length === 0) return true;

      const haystack = [
        item.slug,
        item.business?.name ?? "",
        item.business?.category ?? "",
        item.business?.address ?? "",
      ];
      return haystack.some((value) => value.toLowerCase().includes(query));
    });
  }, [items, ratingFilter, searchQuery]);

  if (access.isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
        <Loader2 className="size-6 animate-spin" aria-hidden />
        <span>{t("loading")}</span>
      </div>
    );
  }

  if (access.isGuest) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <ConsumerSavedEmptyState
          title={t("emptyGuestTitle")}
          description={t("emptyGuestDescription")}
          signInLabel={t("signInCta")}
        />
      </div>
    );
  }

  if (!access.canFollowBusiness) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <ConsumerSavedEmptyState
          title={t("notAvailableTitle")}
          description={t("notAvailableDescription")}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      {followedSlugs.length === 0 ? (
        <ConsumerSavedEmptyState
          title={t("emptyTitle")}
          description={t("emptyDescription")}
          action={
            <Button variant="outline" asChild>
              <Link href="/">{t("browseCta")}</Link>
            </Button>
          }
        />
      ) : isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="size-6 animate-spin" aria-hidden />
          <span>{t("loading")}</span>
        </div>
      ) : items.length === 0 ? (
        <ConsumerSavedEmptyState
          title={t("emptyTitle")}
          description={t("emptyDescription")}
          action={
            <Button variant="outline" asChild>
              <Link href="/">{t("browseCta")}</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-lg border border-border/60 bg-background p-4 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-2">
              <Label htmlFor="following-search">{t("searchLabel")}</Label>
              <Input
                id="following-search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={t("searchPlaceholder")}
              />
            </div>
            <div className="space-y-2 sm:w-[14rem]">
              <Label>{t("ratingLabel")}</Label>
              <Select
                value={ratingFilter}
                onValueChange={(value) =>
                  setRatingFilter(value as FollowingRatingFilter)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("ratingAll")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("ratingAll")}</SelectItem>
                  <SelectItem value="4plus">{t("rating4plus")}</SelectItem>
                  <SelectItem value="3plus">{t("rating3plus")}</SelectItem>
                  <SelectItem value="2plus">{t("rating2plus")}</SelectItem>
                  <SelectItem value="noRating">{t("ratingNoReviews")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {hasFilters ? (
              <CatalogClearButton
                onClick={clearFilters}
                ariaLabel={t("clearFiltersAll")}
                label={t("clearFilters")}
                className="sm:mb-0.5"
              />
            ) : null}
          </div>

          {filteredItems.length === 0 ? (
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

function matchesFollowingRatingFilter(
  item: ResolvedFollowingItem,
  filter: FollowingRatingFilter,
): boolean {
  if (filter === "all") return true;

  if (!item.business) {
    return filter === "noRating";
  }

  const averageRating = getBusinessAverageRating(item.business);
  const reviewCount = getBusinessReviewCount(item.business);
  const hasRating = averageRating !== null && reviewCount > 0;

  if (filter === "noRating") return !hasRating;
  if (!hasRating) return false;

  if (filter === "4plus") return averageRating >= 4;
  if (filter === "3plus") return averageRating >= 3;
  if (filter === "2plus") return averageRating >= 2;
  return true;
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
