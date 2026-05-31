"use client";

import { useCallback, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { useClientFavorites } from "@/domains/business/hooks/use-client-favorites";
import { useClientRequests } from "@/domains/business/hooks/use-client-requests";
import { useResolvedCatalogItemKeys } from "@/domains/business/hooks/use-resolved-catalog-item-keys";
import {
  UNCATEGORIZED,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import { BusinessCatalogueItemDetailDialog } from "@/domains/business/components/business-catalogue-item-detail-dialog";
import { CatalogSearchItemCard } from "@/domains/business/components/catalog-search-item-card";
import { ConsumerSavedEmptyState } from "@/domains/business/components/consumer-saved-empty-state";
import { CatalogClearButton } from "@/domains/business/components/catalog-clear-button";
import {
  CatalogResultGridSkeleton,
  CatalogSearchItemCardSkeleton,
} from "@/domains/business/components/catalog-search-card-skeleton";
import { catalogItemStorageKey } from "@/domains/business/catalog-item-storage-key";
import { useBusinessById } from "@/domains/business/queries";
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
  CATALOG_SEARCH_GRID_CELL_CLASS,
  CATALOG_SEARCH_ITEM_GRID_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import type {
  BusinessPublic,
  CatalogSearchProductHit,
  CatalogSearchServiceHit,
} from "@/domains/business/schemas";

type FavoritesSort =
  | "addedDesc"
  | "addedAsc"
  | "priceAsc"
  | "priceDesc"
  | "ratingAsc"
  | "ratingDesc";

type CatalogItemDetailTarget = Readonly<{
  entry: CatalogueItem;
  businessId: number;
  slug: string;
  businessName: string;
}>;

function FavoritesBusinessGroup({
  businessId,
  items,
  onRemove,
  onOpenDetail,
}: Readonly<{
  businessId: number;
  items: CatalogueItem[];
  onRemove: (entry: CatalogueItem) => void;
  onOpenDetail: (entry: CatalogueItem, business: BusinessPublic) => void;
}>) {
  const t = useTranslations("dashboard.consumer.favorites");
  const { data: business, isLoading } = useBusinessById(businessId);

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold text-foreground">
        {isLoading ? (
          <Skeleton className="h-5 w-40" />
        ) : business ? (
          <Link
            href={`/business/${business.slug}`}
            className="hover:text-neutral-700"
          >
            {business.name}
          </Link>
        ) : (
          t("unknownBusiness")
        )}
      </h2>
      <ul className={CATALOG_SEARCH_ITEM_GRID_CLASS}>
        {items.map((entry) => (
          <li
            key={`${entry.kind}-${entry.item.id}`}
            className={CATALOG_SEARCH_GRID_CELL_CLASS}
          >
            {business ? (
              <FavoriteCatalogItemCard
                business={business}
                entry={entry}
                onRemove={() => onRemove(entry)}
                onOpenDetail={() => onOpenDetail(entry, business)}
              />
            ) : isLoading ? (
              <CatalogSearchItemCardSkeleton />
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

function FavoriteCatalogItemCard({
  business,
  entry,
  onRemove,
  onOpenDetail,
}: Readonly<{
  business: BusinessPublic;
  entry: CatalogueItem;
  onRemove: () => void;
  onOpenDetail: () => void;
}>) {
  return (
    <CatalogSearchItemCard
      hit={toCatalogSearchItemHit(entry, business)}
      onSelect={onOpenDetail}
      favoriteAction={{
        isFavorite: true,
        onToggle: onRemove,
      }}
    />
  );
}

function toCatalogSearchItemHit(
  entry: CatalogueItem,
  business: BusinessPublic,
): CatalogSearchServiceHit | CatalogSearchProductHit {
  const businessHit = {
    id: business.id,
    slug: business.slug,
    name: business.name,
    logo: business.logo,
  };

  if (entry.kind === "service") {
    return {
      service: {
        id: entry.item.id,
        name: entry.item.name,
        description: entry.item.description,
        price: entry.item.price,
        currency: entry.item.currency,
        category: entry.item.category,
        image: entry.item.image,
        averageRating: entry.item.averageRating,
        reviewCount: entry.item.reviewCount,
      },
      business: businessHit,
    };
  }

  return {
    product: {
      id: entry.item.id,
      name: entry.item.name,
      description: entry.item.description,
      price: entry.item.price,
      currency: entry.item.currency,
      category: entry.item.category,
      image: entry.item.image,
      averageRating: entry.item.averageRating,
      reviewCount: entry.item.reviewCount,
    },
    business: businessHit,
  };
}

export function ConsumerFavoritesPageClient() {
  const t = useTranslations("dashboard.consumer.favorites");
  const tBusiness = useTranslations("business");
  const router = useRouter();
  const access = useConsumerAccess();
  const clientFavorites = useClientFavorites();
  const clientRequests = useClientRequests();
  const { entries, isLoading } = useResolvedCatalogItemKeys(
    access.canAddToFavorites ? clientFavorites.itemKeys : [],
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [priceRangeInput, setPriceRangeInput] = useState("");
  const [favoritesSort, setFavoritesSort] = useState<FavoritesSort>("addedDesc");
  const addedOrderByKey = useMemo(() => {
    const indexByKey = new Map<string, number>();
    clientFavorites.itemKeys.forEach((key, index) => {
      indexByKey.set(key, index);
    });
    return indexByKey;
  }, [clientFavorites.itemKeys]);

  const [catalogDetail, setCatalogDetail] = useState<CatalogItemDetailTarget | null>(
    null,
  );
  const [catalogDetailOpen, setCatalogDetailOpen] = useState(false);

  const formatCategory = useCallback(
    (category: string) =>
      category === UNCATEGORIZED ? tBusiness("otherCategory") : category,
    [tBusiness],
  );

  const handleOpenItemDetail = useCallback(
    (entry: CatalogueItem, business: BusinessPublic) => {
      setCatalogDetail({
        entry,
        businessId: business.id,
        slug: business.slug,
        businessName: business.name,
      });
      setCatalogDetailOpen(true);
    },
    [],
  );

  const handleCatalogDetailOpenChange = useCallback((open: boolean) => {
    setCatalogDetailOpen(open);
    if (!open) setCatalogDetail(null);
  }, []);

  const handleAddToFavorites = useCallback(
    (entry: CatalogueItem) => {
      if (!access.canAddToFavorites) return;
      if (clientFavorites.isFavorite(entry)) {
        clientFavorites.removeFromFavorites(entry);
        toast.success(tBusiness("catalogue.removedFromFavorites"));
        return;
      }
      clientFavorites.addToFavorites(entry);
      toast.success(tBusiness("catalogue.addedToFavorites"));
    },
    [access.canAddToFavorites, clientFavorites, tBusiness],
  );

  const handleAddToRequest = useCallback(
    (entry: CatalogueItem) => {
      if (!access.canAddToRequest) return;
      if (clientRequests.isInRequest(entry)) {
        clientRequests.removeFromRequest(entry);
        toast.success(tBusiness("catalogue.removedFromRequest"));
        return;
      }
      clientRequests.addToRequest(entry);
      toast.success(tBusiness("catalogue.addedToRequest"));
      router.push(
        `/requests?item=${encodeURIComponent(catalogItemStorageKey(entry))}`,
      );
    },
    [access.canAddToRequest, clientRequests, router, tBusiness],
  );

  const clearFilters = useCallback(() => {
    setSearchQuery("");
    setPriceRangeInput("");
    setFavoritesSort("addedDesc");
  }, []);

  const hasFilters =
    searchQuery.trim().length > 0 ||
    priceRangeInput.trim().length > 0 ||
    favoritesSort !== "addedDesc";
  const filtersPanel = (
    <div className="flex flex-col gap-3 rounded-lg border border-border/60 bg-background p-4 sm:flex-row sm:items-end">
      <div className="flex-1 space-y-2">
        <Label htmlFor="favorites-search">{t("searchLabel")}</Label>
        <Input
          id="favorites-search"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder={t("searchPlaceholder")}
        />
      </div>
      <div className="space-y-2 sm:w-[18rem]">
        <Label htmlFor="favorites-price-range">{t("priceRangeLabel")}</Label>
        <Input
          id="favorites-price-range"
          inputMode="decimal"
          value={priceRangeInput}
          onChange={(event) => setPriceRangeInput(event.target.value)}
          placeholder={t("priceRangePlaceholder")}
        />
      </div>
      <div className="space-y-2 sm:w-[14rem]">
        <Label>{t("sortLabel")}</Label>
        <Select
          value={favoritesSort}
          onValueChange={(value) => setFavoritesSort(value as FavoritesSort)}
        >
          <SelectTrigger>
            <SelectValue placeholder={t("sortPlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="addedDesc">{t("sortAddedDesc")}</SelectItem>
            <SelectItem value="addedAsc">{t("sortAddedAsc")}</SelectItem>
            <SelectItem value="priceAsc">{t("sortPriceAsc")}</SelectItem>
            <SelectItem value="priceDesc">{t("sortPriceDesc")}</SelectItem>
            <SelectItem value="ratingAsc">{t("sortRatingAsc")}</SelectItem>
            <SelectItem value="ratingDesc">{t("sortRatingDesc")}</SelectItem>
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
  );

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const { minPrice, maxPrice } = parsePriceRangeInput(priceRangeInput);

    let filtered = entries;

    if (query.length > 0) {
      filtered = filtered.filter((entry) => {
        const name = entry.item.name.toLowerCase();
        const description = entry.item.description?.toLowerCase() ?? "";
        return name.includes(query) || description.includes(query);
      });
    }

    if (minPrice !== null) {
      filtered = filtered.filter((entry) => {
        const price = parseItemPrice(entry.item.price);
        return price !== null && price >= minPrice;
      });
    }

    if (maxPrice !== null) {
      filtered = filtered.filter((entry) => {
        const price = parseItemPrice(entry.item.price);
        return price !== null && price <= maxPrice;
      });
    }

    return [...filtered].sort((a, b) => {
      if (favoritesSort === "addedAsc" || favoritesSort === "addedDesc") {
        return compareByAddedOrder(a, b, addedOrderByKey, favoritesSort);
      }

      if (favoritesSort === "priceAsc" || favoritesSort === "priceDesc") {
        const missingPrice =
          favoritesSort === "priceAsc"
            ? Number.POSITIVE_INFINITY
            : Number.NEGATIVE_INFINITY;
        const aPrice = parseItemPrice(a.item.price) ?? missingPrice;
        const bPrice = parseItemPrice(b.item.price) ?? missingPrice;
        if (aPrice !== bPrice) {
          return favoritesSort === "priceAsc" ? aPrice - bPrice : bPrice - aPrice;
        }
        return compareByAddedOrder(a, b, addedOrderByKey, "addedDesc");
      }

      const missingRating =
        favoritesSort === "ratingAsc"
          ? Number.POSITIVE_INFINITY
          : Number.NEGATIVE_INFINITY;
      const aRating = a.item.averageRating ?? missingRating;
      const bRating = b.item.averageRating ?? missingRating;
      if (aRating !== bRating) {
        return favoritesSort === "ratingAsc"
          ? aRating - bRating
          : bRating - aRating;
      }
      return compareByAddedOrder(a, b, addedOrderByKey, "addedDesc");
    });
  }, [addedOrderByKey, entries, favoritesSort, priceRangeInput, searchQuery]);

  const grouped = useMemo(
    () => groupEntriesByBusiness(filteredEntries),
    [filteredEntries],
  );

  const handleRemove = useCallback(
    (entry: CatalogueItem) => {
      clientFavorites.removeFromFavorites(entry);
      toast.success(t("removed"));
    },
    [clientFavorites, t],
  );

  if (access.isLoading) {
    return (
      <div className="mx-auto w-full max-w-6xl">
        <CatalogResultGridSkeleton kind="items" count={8} />
      </div>
    );
  }

  if (access.isGuest) {
    return (
      <div className="mx-auto w-full max-w-6xl">
        <ConsumerSavedEmptyState
          title={t("emptyGuestTitle")}
          description={t("emptyGuestDescription")}
          signInLabel={t("signInCta")}
        />
      </div>
    );
  }

  if (!access.canAddToFavorites) {
    return (
      <div className="mx-auto w-full max-w-6xl">
        <ConsumerSavedEmptyState
          title={t("notAvailableTitle")}
          description={t("notAvailableDescription")}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      {clientFavorites.itemKeys.length === 0 ? (
        <ConsumerSavedEmptyState
          title={t("emptyTitle")}
          description={t("emptyDescription")}
          action={
            <Button variant="secondary" asChild>
              <Link href="/">{t("browseCta")}</Link>
            </Button>
          }
        />
      ) : isLoading ? (
        <>
          {filtersPanel}
          <CatalogResultGridSkeleton kind="items" count={8} />
        </>
      ) : entries.length === 0 ? (
        <ConsumerSavedEmptyState
          title={t("emptyTitle")}
          description={t("staleDescription")}
          action={
            <Button variant="secondary" asChild>
              <Link href="/">{t("browseCta")}</Link>
            </Button>
          }
        />
      ) : (
        <>
          {filtersPanel}

          {grouped.length === 0 ? (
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
            <>
              <div className="space-y-8">
                {grouped.map((group) => (
                  <FavoritesBusinessGroup
                    key={group.businessId}
                    businessId={group.businessId}
                    items={group.items}
                    onRemove={handleRemove}
                    onOpenDetail={handleOpenItemDetail}
                  />
                ))}
              </div>
            </>
          )}
        </>
      )}

      <BusinessCatalogueItemDetailDialog
        businessId={catalogDetail?.businessId ?? 0}
        slug={catalogDetail?.slug ?? ""}
        businessName={catalogDetail?.businessName}
        entry={catalogDetail?.entry ?? null}
        open={catalogDetailOpen}
        onOpenChange={handleCatalogDetailOpenChange}
        formatCategory={formatCategory}
        onAddToFavorites={
          access.canAddToFavorites && catalogDetail ? handleAddToFavorites : undefined
        }
        onAddToRequest={
          access.canAddToRequest && catalogDetail ? handleAddToRequest : undefined
        }
        isFavorite={
          catalogDetail?.entry
            ? clientFavorites.isFavorite(catalogDetail.entry)
            : false
        }
        isInRequest={
          catalogDetail?.entry
            ? clientRequests.isInRequest(catalogDetail.entry)
            : false
        }
      />
    </div>
  );
}

type FavoritesGroup = Readonly<{
  businessId: number;
  items: CatalogueItem[];
}>;

function groupEntriesByBusiness(entries: CatalogueItem[]): FavoritesGroup[] {
  const map = new Map<number, CatalogueItem[]>();
  for (const entry of entries) {
    const id = entry.item.businessId;
    const list = map.get(id) ?? [];
    list.push(entry);
    map.set(id, list);
  }
  return [...map.entries()].map(([businessId, items]) => ({ businessId, items }));
}

function compareByAddedOrder(
  a: CatalogueItem,
  b: CatalogueItem,
  addedOrderByKey: ReadonlyMap<string, number>,
  sort: "addedAsc" | "addedDesc",
): number {
  const missingOrder = sort === "addedAsc" ? Number.POSITIVE_INFINITY : -1;
  const aOrder = addedOrderByKey.get(catalogItemStorageKey(a)) ?? missingOrder;
  const bOrder = addedOrderByKey.get(catalogItemStorageKey(b)) ?? missingOrder;
  return sort === "addedAsc" ? aOrder - bOrder : bOrder - aOrder;
}

function parsePriceInput(value: string): number | null {
  const raw = value.trim();
  if (raw.length === 0) return null;
  const normalised = raw.replace(",", ".");
  const parsed = Number(normalised);
  if (!Number.isFinite(parsed)) return null;
  return parsed;
}

function parsePriceRangeInput(value: string): {
  minPrice: number | null;
  maxPrice: number | null;
} {
  const raw = value.trim();
  if (raw.length === 0) return { minPrice: null, maxPrice: null };

  const matches = raw.match(/(\d+(?:[.,]\d+)?)/g);
  if (!matches || matches.length === 0) return { minPrice: null, maxPrice: null };

  const min = matches[0] ? parsePriceInput(matches[0]) : null;
  const max = matches[1] ? parsePriceInput(matches[1]) : null;

  if (min !== null && max !== null && min > max) {
    return { minPrice: max, maxPrice: min };
  }

  return { minPrice: min, maxPrice: max };
}

function parseItemPrice(value: string): number | null {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  return parsed;
}
