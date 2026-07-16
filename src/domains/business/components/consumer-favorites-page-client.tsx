"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { replaceBrowserUrl } from "@/shared/lib/replace-browser-url";
import { setsEqualStrings } from "@/shared/lib/sync-consumer-saved-set";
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
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import {
  ConsumerSavedEmptyPage,
  ConsumerSavedEmptyState,
} from "@/domains/business/components/consumer-saved-empty-state";
import {
  CatalogSearchToolbar,
  type CatalogResultSort,
} from "@/domains/business/components/catalog-search-toolbar";
import {
  CatalogResultGridSkeleton,
  CatalogSearchItemCardSkeleton,
} from "@/domains/business/components/catalog-search-card-skeleton";
import { catalogItemStorageKey } from "@/domains/business/catalog-item-storage-key";
import { CatalogPriceRangeInput } from "@/domains/business/components/catalog-price-range-input";
import {
  itemPriceMatchesRange,
  parsePriceRangeInput,
} from "@/domains/business/lib/catalog-price-filter";
import { SegmentedControl } from "@/shared/components/segmented-control";
import { Button } from "@/shared/components/ui/button";
import { AppLogo } from "@/shared/components/app-logo";
import {
  useCatalogMobileToolbarSlot,
  useHomeMobileChromeMenu,
} from "@/domains/marketing/components/home-mobile-chrome-context";
import { DataLoadError } from "@/shared/components/data-load-error";
import {
  CATALOG_LCP_FETCH_PRIORITY_INDEX,
  CATALOG_SEARCH_GRID_CELL_CLASS,
  CATALOG_SEARCH_ITEM_GRID_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import type {
  BusinessPublic,
  CatalogSearchProductHit,
  CatalogSearchServiceHit,
} from "@/domains/business/schemas";
import type { ResolvedCatalogBusinessPayload } from "@/domains/business/queries/resolved-catalog-item-query";

type CatalogItemDetailTarget = Readonly<{
  entry: CatalogueItem;
  businessId: number;
  slug: string;
  businessName: string;
}>;
type FavoriteSort = CatalogResultSort;
const FAVORITE_SORTS = ["newest", "highest", "lowest"] as const satisfies readonly FavoriteSort[];
const FAVORITE_KIND_OPTIONS = ["services", "products"] as const;

type FavoriteKind = (typeof FAVORITE_KIND_OPTIONS)[number];

type ConsumerFavoritesPageClientProps = Readonly<{
  initialItemKeys?: readonly string[];
  initialPayloadsByBusinessId?: Readonly<
    Record<number, ResolvedCatalogBusinessPayload>
  >;
}>;

function useHasHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

function parseFavoriteSortParam(value: string | null): FavoriteSort {
  if (value && (FAVORITE_SORTS as readonly string[]).includes(value)) {
    return value as FavoriteSort;
  }
  return "newest";
}

function parseFavoriteKindParam(value: string | null): FavoriteKind {
  if (value === "products") return "products";
  return "services";
}

function getInitialFavoritesSearchState(): {
  searchQuery: string;
  priceRangeInput: string;
  sort: FavoriteSort;
  kind: FavoriteKind;
} {
  if (typeof window === "undefined") {
    return {
      searchQuery: "",
      priceRangeInput: "",
      sort: "newest",
      kind: "services",
    };
  }

  const params = new URLSearchParams(window.location.search);
  return {
    searchQuery: params.get("q") ?? "",
    priceRangeInput: params.get("price") ?? "",
    sort: parseFavoriteSortParam(params.get("sort")),
    kind: parseFavoriteKindParam(params.get("kind")),
  };
}

function buildFavoritesSearchQuery({
  searchQuery,
  priceRangeInput,
  sort,
  kind,
}: {
  searchQuery: string;
  priceRangeInput: string;
  sort: FavoriteSort;
  kind: FavoriteKind;
}): string {
  const nextParams = new URLSearchParams();
  if (searchQuery.trim().length > 0) {
    nextParams.set("q", searchQuery);
  }
  if (priceRangeInput.trim().length > 0) {
    nextParams.set("price", priceRangeInput);
  }
  if (sort !== "newest") {
    nextParams.set("sort", sort);
  }
  if (kind !== "services") {
    nextParams.set("kind", kind);
  }
  return nextParams.toString();
}

function FavoriteCatalogItemUnresolvedCard({
  entry,
  onRemove,
}: Readonly<{
  entry: CatalogueItem;
  onRemove: () => void;
}>) {
  const t = useTranslations("dashboard.consumer.favorites");
  const tConsumer = useTranslations("dashboard.consumer");

  return (
    <div className="flex h-full min-h-[280px] flex-col overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className="relative aspect-[4/3] w-full bg-muted">
        <CatalogMediaPlaceholder
          variant={entry.kind === "service" ? "service" : "product"}
        />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="truncate font-semibold text-foreground">{entry.item.name}</p>
        <p className="text-sm text-muted-foreground">{t("favoriteItemUnavailable")}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-auto w-fit"
          onClick={onRemove}
        >
          {tConsumer("removeItem")}
        </Button>
      </div>
    </div>
  );
}

function FavoriteCatalogItemCell({
  entry,
  business,
  isBusinessLoading,
  onRemove,
  onOpenDetail,
  priority,
  fetchPriority,
}: Readonly<{
  entry: CatalogueItem;
  business: BusinessPublic | null;
  isBusinessLoading: boolean;
  onRemove: (entry: CatalogueItem) => void;
  onOpenDetail: (entry: CatalogueItem, business: BusinessPublic) => void;
  priority?: boolean;
  fetchPriority?: "high" | "low" | "auto";
}>) {
  return (
    <li className={CATALOG_SEARCH_GRID_CELL_CLASS}>
      {business ? (
        <FavoriteCatalogItemCard
          business={business}
          entry={entry}
          onRemove={() => onRemove(entry)}
          onOpenDetail={() => onOpenDetail(entry, business)}
          priority={priority}
          fetchPriority={fetchPriority}
        />
      ) : isBusinessLoading ? (
        <CatalogSearchItemCardSkeleton />
      ) : (
        <FavoriteCatalogItemUnresolvedCard
          entry={entry}
          onRemove={() => onRemove(entry)}
        />
      )}
    </li>
  );
}

function FavoriteCatalogItemCard({
  business,
  entry,
  onRemove,
  onOpenDetail,
  priority,
  fetchPriority,
}: Readonly<{
  business: BusinessPublic;
  entry: CatalogueItem;
  onRemove: () => void;
  onOpenDetail: () => void;
  priority?: boolean;
  fetchPriority?: "high" | "low" | "auto";
}>) {
  return (
    <CatalogSearchItemCard
      hit={toCatalogSearchItemHit(entry, business)}
      onSelect={onOpenDetail}
      priority={priority}
      fetchPriority={fetchPriority}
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
        slug: entry.item.slug,
        name: entry.item.name,
        description: entry.item.description,
        price: entry.item.price,
        currency: entry.item.currency,
        category: entry.item.category,
        image: entry.item.image,
        images: entry.item.images,
        averageRating: entry.item.averageRating,
        reviewCount: entry.item.reviewCount,
      },
      business: businessHit,
    };
  }

  return {
    product: {
      id: entry.item.id,
      slug: entry.item.slug,
      name: entry.item.name,
      description: entry.item.description,
      price: entry.item.price,
      currency: entry.item.currency,
      category: entry.item.category,
      image: entry.item.image,
      images: entry.item.images,
      averageRating: entry.item.averageRating,
      reviewCount: entry.item.reviewCount,
    },
    business: businessHit,
  };
}

export function ConsumerFavoritesPageClient({
  initialItemKeys = [],
  initialPayloadsByBusinessId = {},
}: ConsumerFavoritesPageClientProps) {
  const t = useTranslations("dashboard.consumer.favorites");
  const tHome = useTranslations("home");
  const tBusiness = useTranslations("business");
  const router = useRouter();
  const access = useConsumerAccess();
  const hasHydrated = useHasHydrated();
  const {
    itemKeys: clientFavoriteItemKeys,
    removeFavoriteKeys,
    ...clientFavorites
  } = useClientFavorites();
  const clientRequests = useClientRequests();
  const tRetry = useTranslations("errorPage");
  // After hydration, client store is authoritative — including empty.
  const itemKeys = useMemo(
    () => (hasHydrated ? clientFavoriteItemKeys : [...initialItemKeys]),
    [clientFavoriteItemKeys, hasHydrated, initialItemKeys],
  );
  const { entries, missingKeys, isLoading, isError, refetch, businessesById } =
    useResolvedCatalogItemKeys(
      access.canAddToFavorites ? itemKeys : [],
      initialPayloadsByBusinessId,
    );

  useEffect(() => {
    if (!hasHydrated) return;
    if (!setsEqualStrings(clientFavoriteItemKeys, initialItemKeys)) {
      router.refresh();
    }
  }, [
    clientFavoriteItemKeys,
    hasHydrated,
    initialItemKeys,
    router,
  ]);

  useEffect(() => {
    if (isLoading || isError || missingKeys.length === 0) return;
    removeFavoriteKeys(missingKeys);
  }, [isError, isLoading, missingKeys, removeFavoriteKeys]);

  const [searchQuery, setSearchQuery] = useState(
    () => getInitialFavoritesSearchState().searchQuery,
  );
  const [priceRangeInput, setPriceRangeInput] = useState(
    () => getInitialFavoritesSearchState().priceRangeInput,
  );
  const [sort, setSort] = useState<FavoriteSort>(
    () => getInitialFavoritesSearchState().sort,
  );
  const [kind, setKind] = useState<FavoriteKind>(
    () => getInitialFavoritesSearchState().kind,
  );
  const hasAutoSelectedKindRef = useRef(false);
  useEffect(() => {
    if (hasAutoSelectedKindRef.current || entries.length === 0 || isLoading) return;

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("kind") === "products" || params.get("kind") === "services") {
        hasAutoSelectedKindRef.current = true;
        return;
      }
    }

    const serviceCount = entries.filter((entry) => entry.kind === "service").length;
    const productCount = entries.filter((entry) => entry.kind === "product").length;

    if (kind === "services" && serviceCount === 0 && productCount > 0) {
      setKind("products");
      hasAutoSelectedKindRef.current = true;
      return;
    }
    if (kind === "products" && productCount === 0 && serviceCount > 0) {
      setKind("services");
      hasAutoSelectedKindRef.current = true;
      return;
    }

    if (serviceCount > 0 || productCount > 0) {
      hasAutoSelectedKindRef.current = true;
    }
  }, [entries, isLoading, kind]);

  const addedOrderByKey = useMemo(() => {
    const indexByKey = new Map<string, number>();
    itemKeys.forEach((key, index) => {
      indexByKey.set(key, index);
    });
    return indexByKey;
  }, [itemKeys]);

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
        return;
      }
      clientFavorites.addToFavorites(entry);
    },
    [access.canAddToFavorites, clientFavorites],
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
    setSort("newest");
    setKind("services");
  }, []);

  const favoriteKindLabels: Record<FavoriteKind, string> = {
    services: tHome("filters.typeServices"),
    products: tHome("filters.typeProducts"),
  };

  useEffect(() => {
    if (typeof window === "undefined") return;

    const nextQuery = buildFavoritesSearchQuery({
      searchQuery,
      priceRangeInput,
      sort,
      kind,
    });
    replaceBrowserUrl(nextQuery);
  }, [kind, priceRangeInput, searchQuery, sort]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const syncFromUrl = () => {
      const nextState = getInitialFavoritesSearchState();
      setSearchQuery(nextState.searchQuery);
      setPriceRangeInput(nextState.priceRangeInput);
      setSort(nextState.sort);
      setKind(nextState.kind);
    };

    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const hasActiveSearchOrFilters =
    searchQuery.trim().length > 0 ||
    priceRangeInput.trim().length > 0 ||
    sort !== "newest" ||
    kind !== "services";

  const homeMobileMenu = useHomeMobileChromeMenu();

  const browseKindLabels = useMemo(
    () => ({
      businesses: tHome("filters.typePages"),
      services: favoriteKindLabels.services,
      products: favoriteKindLabels.products,
    }),
    [favoriteKindLabels.products, favoriteKindLabels.services, tHome],
  );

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
      kind,
      onKindChange: (value: "businesses" | "services" | "products") => {
        if (value === "services" || value === "products") {
          setKind(value);
        }
      },
      kindOptions: ["services", "products"] as const,
      browseKindLabels,
      browseKindAriaLabel: tHome("filters.typeLabel"),
      filtersToggleLabel: tHome("filters.toggle"),
      priceRangeInput,
      onPriceRangeInputChange: setPriceRangeInput,
      priceRangeLabel: t("priceRangeLabel"),
      priceRangePlaceholder: t("priceRangePlaceholder"),
    };
  }, [
    browseKindLabels,
    clearFilters,
    hasActiveSearchOrFilters,
    kind,
    priceRangeInput,
    searchQuery,
    sort,
    t,
    tBusiness,
    tHome,
  ]);

  const mobileToolbar = useMemo(
    () => (
      <CatalogSearchToolbar
        {...catalogToolbarProps}
        inputId="favorites-search-mobile"
        variant="unified"
        mobileFiltersMenu
        embedKindInFilters
        embedSortInFilters
        embedPriceInFilters
        kindFilterDefault="services"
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
        inputId="favorites-search"
        secondaryRow={
          <div className="flex min-w-0 flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-2">
            <SegmentedControl
              value={kind}
              onChange={(value) => {
                if (value === "services" || value === "products") {
                  setKind(value);
                }
              }}
              options={FAVORITE_KIND_OPTIONS.map((option) => ({
                value: option,
                label: favoriteKindLabels[option],
              }))}
              ariaLabel={tHome("filters.typeLabel")}
              size="md"
              className="w-fit max-w-full"
            />
            <CatalogPriceRangeInput
              id="favorites-price-range"
              label={t("priceRangeLabel")}
              placeholder={t("priceRangePlaceholder")}
              value={priceRangeInput}
              onChange={setPriceRangeInput}
              className="w-full sm:w-[9.5rem] sm:shrink-0"
            />
          </div>
        }
      />
    </div>
  );

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const { minPrice, maxPrice } = parsePriceRangeInput(priceRangeInput);

    let filtered = entries.filter((entry) => {
      if (kind === "services") return entry.kind === "service";
      return entry.kind === "product";
    });

    if (query.length > 0) {
      filtered = filtered.filter((entry) => {
        const name = entry.item.name.toLowerCase();
        const description = entry.item.description?.toLowerCase() ?? "";
        return name.includes(query) || description.includes(query);
      });
    }

    if (minPrice !== null) {
      filtered = filtered.filter((entry) =>
        itemPriceMatchesRange(entry.item.price, minPrice, null),
      );
    }

    if (maxPrice !== null) {
      filtered = filtered.filter((entry) =>
        itemPriceMatchesRange(entry.item.price, null, maxPrice),
      );
    }

    if (sort === "newest") {
      return [...filtered].sort((a, b) =>
        compareByAddedOrder(a, b, addedOrderByKey, "addedDesc"),
      );
    }

    return [...filtered].sort((a, b) =>
      compareByRating(
        a,
        b,
        sort === "highest" ? "desc" : "asc",
        addedOrderByKey,
      ),
    );
  }, [
    addedOrderByKey,
    entries,
    kind,
    priceRangeInput,
    searchQuery,
    sort,
  ]);

  const firstImageCardIndex = useMemo(
    () => filteredEntries.findIndex((entry) => Boolean(entry.item.image)),
    [filteredEntries],
  );
  const alternateKind = kind === "services" ? "products" : "services";
  const kindMismatchHint = useMemo((): FavoriteKind | null => {
    if (entries.length === 0 || filteredEntries.length > 0) return null;
    if (searchQuery.trim().length > 0 || priceRangeInput.trim().length > 0) {
      return null;
    }
    const alternateCount = entries.filter((entry) =>
      alternateKind === "services"
        ? entry.kind === "service"
        : entry.kind === "product",
    ).length;
    return alternateCount > 0 ? alternateKind : null;
  }, [
    alternateKind,
    entries,
    filteredEntries.length,
    priceRangeInput,
    searchQuery,
  ]);
  const lcpCardIndex =
    firstImageCardIndex === -1
      ? CATALOG_LCP_FETCH_PRIORITY_INDEX
      : firstImageCardIndex;

  const hasPrefetchedPayloads =
    Object.keys(initialPayloadsByBusinessId).length > 0;
  const showResolveSkeleton =
    isLoading && itemKeys.length > 0 && !hasPrefetchedPayloads;

  const handleRemove = useCallback(
    (entry: CatalogueItem) => {
      clientFavorites.removeFromFavorites(entry);
      toast.success(t("removed"));
    },
    [clientFavorites, t],
  );

  if (access.isLoading) {
    return (
      <div className="w-full">
        <CatalogResultGridSkeleton kind="services" count={8} />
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

  if (!access.canAddToFavorites) {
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
      {itemKeys.length === 0 ? (
        <ConsumerSavedEmptyPage>
          <ConsumerSavedEmptyState
            title={t("emptyTitle")}
            description={t("emptyDescription")}
            action={
              <Button variant="secondary" asChild>
                <Link href="/">{t("browseCta")}</Link>
              </Button>
            }
          />
        </ConsumerSavedEmptyPage>
      ) : showResolveSkeleton ? (
        <>
          {filtersPanel}
          <CatalogResultGridSkeleton kind={kind} count={8} />
        </>
      ) : isError ? (
        <ConsumerSavedEmptyPage>
          <DataLoadError
            title={t("resolveItemsError")}
            retryLabel={tRetry("tryAgain")}
            onRetry={refetch}
          />
        </ConsumerSavedEmptyPage>
      ) : entries.length === 0 && missingKeys.length > 0 && !isLoading ? (
        <CatalogResultGridSkeleton kind={kind} count={Math.min(itemKeys.length, 8)} />
      ) : entries.length === 0 && missingKeys.length === 0 ? (
        <ConsumerSavedEmptyPage>
          <ConsumerSavedEmptyState
            title={t("emptyTitle")}
            description={t("staleDescription")}
            action={
              <Button variant="secondary" asChild>
                <Link href="/">{t("browseCta")}</Link>
              </Button>
            }
          />
        </ConsumerSavedEmptyPage>
      ) : (
        <>
          {filtersPanel}

          {filteredEntries.length === 0 ? (
            <div className="flex w-full justify-center py-8">
              <ConsumerSavedEmptyState
                title={
                  kindMismatchHint === "products"
                    ? t("emptyProductsTitle")
                    : kindMismatchHint === "services"
                      ? t("emptyServicesTitle")
                      : t("filteredEmptyTitle")
                }
                description={
                  kindMismatchHint != null
                    ? kindMismatchHint === "products"
                      ? t("emptyProductsDescription")
                      : t("emptyServicesDescription")
                    : t("filteredEmptyDescription")
                }
                action={
                  kindMismatchHint != null ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setKind(kindMismatchHint)}
                    >
                      {t("showKindCta", {
                        kind: favoriteKindLabels[kindMismatchHint],
                      })}
                    </Button>
                  ) : hasActiveSearchOrFilters ? (
                    <Button type="button" variant="secondary" onClick={clearFilters}>
                      {t("clearFiltersAll")}
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <ul className={CATALOG_SEARCH_ITEM_GRID_CLASS}>
              {filteredEntries.map((entry, index) => (
                <FavoriteCatalogItemCell
                  key={catalogItemStorageKey(entry)}
                  entry={entry}
                  business={businessesById.get(entry.item.businessId) ?? null}
                  isBusinessLoading={
                    isLoading &&
                    !businessesById.has(entry.item.businessId)
                  }
                  onRemove={handleRemove}
                  onOpenDetail={handleOpenItemDetail}
                  priority={index === lcpCardIndex}
                  fetchPriority={index === lcpCardIndex ? "high" : undefined}
                />
              ))}
            </ul>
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

function compareByRating(
  a: CatalogueItem,
  b: CatalogueItem,
  order: "asc" | "desc",
  addedOrderByKey: ReadonlyMap<string, number>,
): number {
  const aRating = getEntryRatingValue(a);
  const bRating = getEntryRatingValue(b);

  if (aRating === null && bRating === null) {
    return compareByAddedOrder(a, b, addedOrderByKey, "addedDesc");
  }
  if (aRating === null) return 1;
  if (bRating === null) return -1;

  const ratingDelta = order === "desc" ? bRating - aRating : aRating - bRating;
  if (ratingDelta !== 0) return ratingDelta;

  return compareByAddedOrder(a, b, addedOrderByKey, "addedDesc");
}

function getEntryRatingValue(entry: CatalogueItem): number | null {
  const averageRating = entry.item.averageRating;
  const reviewCount = entry.item.reviewCount;

  if (
    typeof averageRating !== "number" ||
    !Number.isFinite(averageRating) ||
    typeof reviewCount !== "number" ||
    !Number.isFinite(reviewCount) ||
    reviewCount <= 0
  ) {
    return null;
  }

  return averageRating;
}
