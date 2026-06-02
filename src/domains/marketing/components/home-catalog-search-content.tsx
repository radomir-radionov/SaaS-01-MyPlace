"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SegmentedControl } from "@/shared/components/segmented-control";
import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { CatalogClearButton } from "@/domains/business/components/catalog-clear-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { CatalogResultGridSkeleton } from "@/domains/business/components/catalog-search-card-skeleton";
import { CatalogSearchBusinessCard } from "@/domains/business/components/catalog-search-business-card";
import { CatalogSearchItemCard } from "@/domains/business/components/catalog-search-item-card";
import {
  CATALOG_SEARCH_BUSINESS_GRID_CLASS,
  CATALOG_SEARCH_GRID_CELL_CLASS,
  CATALOG_SEARCH_ITEM_GRID_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import {
  CatalogFilterFields,
  CatalogFiltersMenu,
} from "@/domains/business/components/catalog-filters-menu";
import {
  mergeCatalogSearchPages,
  useCatalogFacets,
  useInfiniteCatalogPages,
  useInfiniteCatalogSearch,
} from "@/domains/business/queries";
import { cn } from "@/shared/lib/utils";
import {
  CATALOG_SEARCH_QUERY_MIN,
  type CatalogSearchKind,
  type CatalogSearchProductHit,
  type CatalogSearchResponse,
  type CatalogSearchServiceHit,
} from "@/domains/business/schemas/catalog-search";
import type { Product, Service } from "@/domains/business/schemas";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, ArrowUpDown, Loader2, Search, SearchX } from "lucide-react";
import { toast } from "sonner";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { catalogSearchHitToCatalogueItem } from "@/domains/business/catalog-search-hit";
import { BusinessCatalogueItemDetailDialog } from "@/domains/business/components/business-catalogue-item-detail-dialog";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { useBusinessFollows } from "@/domains/business/hooks/use-business-follows";
import { useClientFavorites } from "@/domains/business/hooks/use-client-favorites";
import { useClientRequests } from "@/domains/business/hooks/use-client-requests";
import { catalogItemStorageKey } from "@/domains/business/catalog-item-storage-key";
import { useRouter } from "@/shared/i18n/navigation";
import { CatalogHeroGnawEdges } from "@/domains/marketing/components/catalog-hero-gnaw-edges";
import { normalizeCatalogCurrency } from "@/domains/business/lib/catalog-currencies";

const SEARCH_DEBOUNCE_MS = 350;
const SCROLL_TO_TOP_THRESHOLD_PX = 520;

/** Home browse/search modes (no combined “all” tab). */
const CATALOG_BROWSE_KINDS = [
  "businesses",
  "services",
  "products",
] as const satisfies readonly CatalogSearchKind[];

type CatalogBrowseKind = (typeof CATALOG_BROWSE_KINDS)[number];

type CatalogGridItem =
  | {
      type: "business";
      key: string;
      business: CatalogSearchResponse["businesses"][number];
    }
  | {
      type: "service";
      key: string;
      hit: CatalogSearchResponse["services"][number];
    }
  | {
      type: "product";
      key: string;
      hit: CatalogSearchResponse["products"][number];
    };

type CatalogItemDetailTarget = Readonly<{
  entry: CatalogueItem;
  businessId: number;
  slug: string;
  businessName: string;
}>;

type CatalogSearchItemHit =
  | CatalogSearchResponse["services"][number]
  | CatalogSearchResponse["products"][number];
type CatalogResultSort = "newest" | "highest" | "lowest";
type ReviewDeepLinkKind = "service" | "product";
const CATALOG_RESULT_SORTS = ["newest", "highest", "lowest"] as const satisfies readonly CatalogResultSort[];

function parseCatalogSortParam(value: string | null): CatalogResultSort {
  if (
    value &&
    (CATALOG_RESULT_SORTS as readonly string[]).includes(value)
  ) {
    return value as CatalogResultSort;
  }
  return "newest";
}

function parseCatalogKindParam(value: string | null): CatalogBrowseKind {
  if (
    value &&
    (CATALOG_BROWSE_KINDS as readonly string[]).includes(value)
  ) {
    return value as CatalogBrowseKind;
  }
  return "businesses";
}

function parseMultiValueParam(
  searchParams: Pick<URLSearchParams, "getAll">,
  key: string,
): string[] {
  const rawValues = searchParams.getAll(key);
  if (rawValues.length === 0) return [];

  const values = rawValues
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter((value) => value.length > 0);

  return [...new Set(values)];
}

function withParamArray(
  params: URLSearchParams,
  key: string,
  values: readonly string[],
): void {
  params.delete(key);
  values.forEach((value) => params.append(key, value));
}

function getInitialHomeSearchState(): {
  input: string;
  kind: CatalogBrowseKind;
  sort: CatalogResultSort;
  category: string[];
  location: string[];
} {
  if (typeof window === "undefined") {
    return {
      input: "",
      kind: "businesses",
      sort: "newest",
      category: [],
      location: [],
    };
  }

  const params = new URLSearchParams(window.location.search);
  return {
    input: params.get("q") ?? "",
    kind: parseCatalogKindParam(params.get("kind")),
    sort: parseCatalogSortParam(params.get("sort")),
    category: parseMultiValueParam(params, "category"),
    location: parseMultiValueParam(params, "location"),
  };
}

function catalogSearchGridClassForItems(
  items: CatalogGridItem[],
  kind: CatalogSearchKind,
): string {
  if (kind === "services" || kind === "products")
    return CATALOG_SEARCH_ITEM_GRID_CLASS;
  if (kind === "businesses") return CATALOG_SEARCH_BUSINESS_GRID_CLASS;
  return items.length > 0 && items.every((item) => item.type !== "business")
    ? CATALOG_SEARCH_ITEM_GRID_CLASS
    : CATALOG_SEARCH_BUSINESS_GRID_CLASS;
}

function buildCatalogGridItems(data: CatalogSearchResponse): CatalogGridItem[] {
  const items: CatalogGridItem[] = [];
  for (const business of data.businesses) {
    items.push({ type: "business", key: `b-${business.id}`, business });
  }
  for (const hit of data.services) {
    items.push({
      type: "service",
      key: `s-${hit.business.slug}-${hit.service.id}`,
      hit,
    });
  }
  for (const hit of data.products) {
    items.push({
      type: "product",
      key: `p-${hit.business.slug}-${hit.product.id}`,
      hit,
    });
  }
  return items;
}

function getCatalogGridItemRating(item: CatalogGridItem): number | null {
  if (item.type === "business") {
    if (
      typeof item.business.averageRating !== "number" ||
      !Number.isFinite(item.business.averageRating) ||
      typeof item.business.reviewCount !== "number" ||
      !Number.isFinite(item.business.reviewCount) ||
      item.business.reviewCount <= 0
    ) {
      return null;
    }
    return item.business.averageRating;
  }

  if (item.type === "service") {
    if (
      typeof item.hit.service.averageRating !== "number" ||
      !Number.isFinite(item.hit.service.averageRating) ||
      typeof item.hit.service.reviewCount !== "number" ||
      !Number.isFinite(item.hit.service.reviewCount) ||
      item.hit.service.reviewCount <= 0
    ) {
      return null;
    }
    return item.hit.service.averageRating;
  }

  if (
    typeof item.hit.product.averageRating !== "number" ||
    !Number.isFinite(item.hit.product.averageRating) ||
    typeof item.hit.product.reviewCount !== "number" ||
    !Number.isFinite(item.hit.product.reviewCount) ||
    item.hit.product.reviewCount <= 0
  ) {
    return null;
  }
  return item.hit.product.averageRating;
}

function sortCatalogGridItems(
  items: CatalogGridItem[],
  sort: CatalogResultSort,
): CatalogGridItem[] {
  if (sort === "newest") return items;

  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const aRating = getCatalogGridItemRating(a.item);
      const bRating = getCatalogGridItemRating(b.item);

      if (aRating === null && bRating === null) return a.index - b.index;
      if (aRating === null) return 1;
      if (bRating === null) return -1;

      const ratingDelta =
        sort === "highest" ? bRating - aRating : aRating - bRating;
      if (ratingDelta !== 0) return ratingDelta;
      return a.index - b.index;
    })
    .map(({ item }) => item);
}

function browseHeadingKey(kind: CatalogSearchKind): string {
  if (kind === "services") return "sections.services";
  if (kind === "products") return "sections.products";
  if (kind === "businesses") return "browseTitle";
  return "filters.typeAll";
}

function catalogResultCount(data: CatalogSearchResponse): number {
  return data.businesses.length + data.services.length + data.products.length;
}

function browseEmptyKey(kind: CatalogSearchKind): string {
  if (kind === "services") return "browseEmptyServices";
  if (kind === "products") return "browseEmptyProducts";
  if (kind === "businesses") return "browseEmpty";
  return "browseEmptyAll";
}

export function HomeCatalogSearchContent() {
  const t = useTranslations("home");
  const tBusiness = useTranslations("business");
  const router = useRouter();
  const access = useConsumerAccess();
  const clientFavorites = useClientFavorites();
  const clientRequests = useClientRequests();
  const { isFollowing, toggleFollow } = useBusinessFollows();

  /** localStorage persists after sign-out — only show “following” UI when the session may use it. */
  const displayIsFollowing = useCallback(
    (slug: string) => access.canFollowBusiness && isFollowing(slug),
    [access.canFollowBusiness, isFollowing],
  );

  const handleAddToFavorites = useCallback(
    (entry: CatalogueItem) => {
      if (!access.canAddToFavorites) {
        if (access.isGuest) {
          toast.error(tBusiness("toast.favoritesSignInRequired"), {
            action: {
              label: tBusiness("toast.followSignInCta"),
              onClick: () => router.push("/sign-in"),
            },
          });
        } else {
          toast.error(tBusiness("toast.favoritesNotAllowed"));
        }
        return;
      }
      if (clientFavorites.isFavorite(entry)) {
        clientFavorites.removeFromFavorites(entry);
        toast.success(tBusiness("catalogue.removedFromFavorites"));
        return;
      }
      clientFavorites.addToFavorites(entry);
      toast.success(tBusiness("catalogue.addedToFavorites"));
    },
    [
      access.canAddToFavorites,
      access.isGuest,
      clientFavorites,
      router,
      tBusiness,
    ],
  );

  const handleAddToRequest = useCallback(
    (entry: CatalogueItem) => {
      if (!access.canAddToRequest) {
        if (access.isGuest) {
          toast.error(tBusiness("toast.requestSignInRequired"), {
            action: {
              label: tBusiness("toast.followSignInCta"),
              onClick: () => router.push("/sign-in"),
            },
          });
        } else {
          toast.error(tBusiness("toast.requestNotAllowed"));
        }
        return;
      }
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
    [access.canAddToRequest, access.isGuest, clientRequests, router, tBusiness],
  );

  const handleToggleRequestForHit = useCallback(
    (hit: CatalogSearchItemHit) => {
      handleAddToRequest(catalogSearchHitToCatalogueItem(hit));
    },
    [handleAddToRequest],
  );

  const handleToggleFavoriteForHit = useCallback(
    (hit: CatalogSearchItemHit) => {
      handleAddToFavorites(catalogSearchHitToCatalogueItem(hit));
    },
    [handleAddToFavorites],
  );

  const isHitInRequest = useCallback(
    (hit: CatalogSearchItemHit) =>
      clientRequests.isInRequest(catalogSearchHitToCatalogueItem(hit)),
    [clientRequests],
  );

  const isHitFavorite = useCallback(
    (hit: CatalogSearchItemHit) =>
      clientFavorites.isFavorite(catalogSearchHitToCatalogueItem(hit)),
    [clientFavorites],
  );

  const handleToggleBusinessFollow = useCallback(
    (slug: string) => {
      if (access.isGuest) {
        toast.error(tBusiness("toast.followSignInRequired"), {
          action: {
            label: tBusiness("toast.followSignInCta"),
            onClick: () => router.push("/sign-in"),
          },
        });
        return;
      }
      if (!access.canFollowBusiness) {
        toast.error(tBusiness("toast.followNotAllowed"));
        return;
      }
      const added = toggleFollow(slug);
      toast.success(
        added
          ? tBusiness("toast.followAdded")
          : tBusiness("toast.followRemoved"),
      );
    },
    [access.canFollowBusiness, access.isGuest, router, tBusiness, toggleFollow],
  );

  const [input, setInput] = useState(() => getInitialHomeSearchState().input);
  const [debounced, setDebounced] = useState("");
  const [kind, setKind] = useState<CatalogBrowseKind>(
    () => getInitialHomeSearchState().kind,
  );
  const [sort, setSort] = useState<CatalogResultSort>(
    () => getInitialHomeSearchState().sort,
  );
  const [category, setCategory] = useState<string[]>(
    () => getInitialHomeSearchState().category,
  );
  const [location, setLocation] = useState<string[]>(
    () => getInitialHomeSearchState().location,
  );
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [catalogDetail, setCatalogDetail] =
    useState<CatalogItemDetailTarget | null>(null);
  const [catalogDetailOpen, setCatalogDetailOpen] = useState(false);
  const [openReviewsOnOpen, setOpenReviewsOnOpen] = useState(false);
  const [focusReviewId, setFocusReviewId] = useState<number | null>(null);
  const deepLinkResolvedRef = useRef(false);

  const formatCategory = useCallback((category: string) => category, []);

  const handleOpenItemDetail = useCallback((hit: CatalogSearchItemHit) => {
    setCatalogDetail({
      entry: catalogSearchHitToCatalogueItem(hit),
      businessId: hit.business.id,
      slug: hit.business.slug,
      businessName: hit.business.name,
    });
    setOpenReviewsOnOpen(false);
    setFocusReviewId(null);
    setCatalogDetailOpen(true);
  }, []);

  const handleCatalogDetailOpenChange = useCallback((open: boolean) => {
    setCatalogDetailOpen(open);
    if (!open) {
      setCatalogDetail(null);
      setOpenReviewsOnOpen(false);
      setFocusReviewId(null);
    }
  }, []);

  const { data: facets, isLoading: facetsLoading } = useCatalogFacets();

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(input), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(id);
  }, [input]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const currentParams = new URLSearchParams(window.location.search);
    const nextParams = new URLSearchParams(currentParams.toString());
    if (input.trim().length > 0) {
      nextParams.set("q", input);
    } else {
      nextParams.delete("q");
    }

    if (kind !== "businesses") {
      nextParams.set("kind", kind);
    } else {
      nextParams.delete("kind");
    }

    if (sort !== "newest") {
      nextParams.set("sort", sort);
    } else {
      nextParams.delete("sort");
    }

    withParamArray(nextParams, "category", category);
    withParamArray(nextParams, "location", location);

    const currentQuery = currentParams.toString();
    const nextQuery = nextParams.toString();
    if (nextQuery === currentQuery) return;

    router.replace(nextQuery.length > 0 ? `/?${nextQuery}` : "/", {
      scroll: false,
    });
  }, [category, input, kind, location, router, sort]);

  useEffect(() => {
    const handleScroll = () => {
      const shouldShow = window.scrollY > SCROLL_TO_TOP_THRESHOLD_PX;
      setShowScrollTop((current) =>
        current === shouldShow ? current : shouldShow,
      );
    };

    const frame = window.requestAnimationFrame(handleScroll);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const resetCatalogSearch = useCallback(() => {
    setInput("");
    setDebounced("");
    setKind("businesses");
    setSort("newest");
    setCategory([]);
    setLocation([]);
  }, []);

  const scrollToTop = useCallback(() => {
    document.scrollingElement?.scrollTo({ top: 0, behavior: "smooth" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const trimmedDebounced = debounced.trim();
  const canSearch = trimmedDebounced.length >= CATALOG_SEARCH_QUERY_MIN;
  const categoryFilter = category.length ? category : undefined;
  const locationFilter = location.length ? location : undefined;

  const searchInfinite = useInfiniteCatalogSearch({
    query: debounced,
    kind,
    category: categoryFilter,
    location: locationFilter,
  });

  const browseInfinite = useInfiniteCatalogPages({
    kind,
    category: categoryFilter,
    location: locationFilter,
    enabled: !canSearch,
  });

  const data = useMemo(
    () =>
      searchInfinite.data
        ? mergeCatalogSearchPages(searchInfinite.data.pages)
        : undefined,
    [searchInfinite.data],
  );

  const browseData = useMemo(
    () =>
      browseInfinite.data
        ? mergeCatalogSearchPages(browseInfinite.data.pages)
        : undefined,
    [browseInfinite.data],
  );

  const isError = canSearch ? searchInfinite.isError : browseInfinite.isError;
  const showLoading = canSearch && searchInfinite.isPending;

  const resultCount = data ? catalogResultCount(data) : 0;
  const browseCount = browseData ? catalogResultCount(browseData) : 0;

  const showEmpty =
    canSearch && !showLoading && !isError && data != null && resultCount === 0;

  const showBrowse =
    !canSearch &&
    !browseInfinite.isPending &&
    !browseInfinite.isError &&
    browseData != null &&
    browseCount > 0;

  const showBrowseLoading = !canSearch && browseInfinite.isPending;
  const isLoadingMore = canSearch
    ? searchInfinite.isFetchingNextPage
    : browseInfinite.isFetchingNextPage;
  const hasMore = canSearch
    ? (searchInfinite.hasNextPage ?? false)
    : (browseInfinite.hasNextPage ?? false);
  const loadMore = useCallback(() => {
    if (canSearch) {
      void searchInfinite.fetchNextPage();
      return;
    }
    void browseInfinite.fetchNextPage();
  }, [browseInfinite, canSearch, searchInfinite]);
  const showBrowseEmpty =
    !canSearch &&
    !showBrowseLoading &&
    !browseInfinite.isError &&
    browseData != null &&
    browseCount === 0;

  useEffect(() => {
    if (deepLinkResolvedRef.current || typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const businessSlug = params.get("businessSlug");
    const itemKindRaw = params.get("itemKind");
    const itemIdRaw = params.get("itemId");
    const openReviews = params.get("openReviews") === "1";
    const reviewIdRaw = params.get("reviewId") ?? params.get("reviewid");

    const hasDeepLinkParams =
      Boolean(businessSlug) && Boolean(itemKindRaw) && Boolean(itemIdRaw);
    if (!hasDeepLinkParams) {
      deepLinkResolvedRef.current = true;
      return;
    }

    if (itemKindRaw !== "service" && itemKindRaw !== "product") {
      deepLinkResolvedRef.current = true;
      return;
    }
    const itemKind = itemKindRaw as ReviewDeepLinkKind;
    const itemId = Number.parseInt(itemIdRaw ?? "", 10);
    const reviewId = reviewIdRaw ? Number.parseInt(reviewIdRaw, 10) : null;
    if (!Number.isFinite(itemId) || itemId <= 0) {
      deepLinkResolvedRef.current = true;
      return;
    }

    let cancelled = false;
    const resolveDeepLink = async () => {
      try {
        const businessRes = await fetch(
          `/api/businesses/slug/${encodeURIComponent(businessSlug!)}`,
          { credentials: "include" },
        );
        if (!businessRes.ok) return;
        const business = (await businessRes.json()) as {
          id: number;
          slug: string;
          name: string;
        };

        const endpoint =
          itemKind === "service"
            ? `/api/services?businessId=${business.id}`
            : `/api/products?businessId=${business.id}`;
        const itemRes = await fetch(endpoint, { credentials: "include" });
        if (!itemRes.ok) return;

        if (itemKind === "service") {
          const services = (await itemRes.json()) as Service[];
          const service = services.find((entry) => entry.id === itemId);
          if (!service || cancelled) return;
          setCatalogDetail({
            entry: {
              kind: "service",
              item: {
                ...service,
                currency: normalizeCatalogCurrency(service.currency),
              },
            },
            businessId: business.id,
            slug: business.slug,
            businessName: business.name,
          });
        } else {
          const products = (await itemRes.json()) as Product[];
          const product = products.find((entry) => entry.id === itemId);
          if (!product || cancelled) return;
          setCatalogDetail({
            entry: {
              kind: "product",
              item: {
                ...product,
                currency: normalizeCatalogCurrency(product.currency),
              },
            },
            businessId: business.id,
            slug: business.slug,
            businessName: business.name,
          });
        }

        if (cancelled) return;
        setOpenReviewsOnOpen(openReviews || Number.isFinite(reviewId));
        setFocusReviewId(Number.isFinite(reviewId) ? reviewId : null);
        setCatalogDetailOpen(true);
      } finally {
        if (!cancelled) {
          deepLinkResolvedRef.current = true;
        }
      }
    };

    void resolveDeepLink();
    return () => {
      cancelled = true;
    };
  }, []);

  const browseKindLabels: Record<CatalogBrowseKind, string> = {
    businesses: t("filters.typePages"),
    services: t("filters.typeServices"),
    products: t("filters.typeProducts"),
  };
  const businessesForLocationMap = canSearch
    ? (data?.businesses ?? [])
    : (browseData?.businesses ?? []);

  /** Skeleton grid only while preloading — no toolbar “Loading” spinner. */
  const toolbarLoading = false;

  return (
    <div className="mx-auto w-full max-w-none">
      <div className="relative -mx-3 -mt-3 mb-2 w-[calc(100%+1.5rem)] md:-mx-5 md:-mt-4 md:w-[calc(100%+2.5rem)]">
        <div className="relative overflow-hidden border-b border-white/15">
          <CatalogHeroGnawEdges />

          <div className="relative z-[2] px-10 py-10 text-center sm:px-14 sm:py-12 md:px-20 md:py-14">
            <h1 className="font-heading text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl md:text-4xl">
              {t("titleBefore")}{" "}
              <span className="font-extrabold text-white">
                {t("titleHighlight")}
              </span>
              {t("titleAfter") ? (
                <span className="text-white"> {t("titleAfter")}</span>
              ) : null}
            </h1>

            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-white/80 md:mt-4 md:text-lg">
              {t("subtitle")}
            </p>
          </div>
        </div>
      </div>

      <div
        className="sticky top-16 z-20 -mx-3 mb-2 w-[calc(100%+1.5rem)] space-y-2 border-b border-border/60 bg-background/95 px-3 pb-4 pt-2 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/80 md:top-0 md:-mx-5 md:w-[calc(100%+2.5rem)] md:px-5"
        role="search"
        aria-label={t("searchLabel")}
      >
        <SearchToolbar
          input={input}
          onInputChange={setInput}
          searchLabel={t("searchLabel")}
          searchPlaceholder={t("searchPlaceholder")}
          isLoading={toolbarLoading}
          loadingLabel={t("loading")}
          category={category}
          location={location}
          facetsLoading={facetsLoading}
          categories={facets?.categories ?? []}
          locations={facets?.locations ?? []}
          popularLocations={facets?.popularLocations ?? []}
          onCategoryChange={setCategory}
          onLocationChange={setLocation}
          categoryLabel={t("filters.categoryLabel")}
          categoryAllLabel={t("filters.categoryAll")}
          categoryEmptyLabel={t("filters.categoryEmpty")}
          categoryOtherLabel={t("filters.categoryOther")}
          categoryNotListedLabel={t("filters.categoryNotListed")}
          locationLabel={t("filters.locationLabel")}
          locationAllLabel={t("filters.locationAll")}
          useCurrentLocationLabel={t("filters.locationUseCurrent")}
          geolocationDeniedMessage={t("filters.locationGeolocationDenied")}
          geolocationFailedMessage={t("filters.locationGeolocationFailed")}
          reverseGeocodeFailedMessage={t(
            "filters.locationReverseGeocodeFailed",
          )}
          pickOnMapLabel={t("filters.locationPickOnMap")}
          mapDialogTitle={t("filters.locationMapDialogTitle")}
          mapDialogHint={t("filters.locationMapDialogHint")}
          mapDialogWarning={t("filters.locationMapDialogWarning")}
          mapBusinesses={businessesForLocationMap}
          filtersToggleLabel={t("filters.toggle")}
          clearAllLabel={t("filters.clearAll")}
          clearShortLabel={t("filters.clearShort")}
          onClearAll={resetCatalogSearch}
          kind={kind}
          sort={sort}
          onSortChange={setSort}
          onKindChange={setKind}
          browseKindLabels={browseKindLabels}
          browseKindAriaLabel={t("filters.typeLabel")}
        />
      </div>

      <div
        className={cn(
          "space-y-7 transition-[padding] duration-300 ease-out",
          showScrollTop && "pb-20 sm:pb-24",
        )}
      >
        {showLoading ? <CatalogResultGridSkeleton kind={kind} /> : null}

        {canSearch && isError ? (
          <p className="py-8 text-center text-sm text-destructive" role="alert">
            {t("error")}
          </p>
        ) : null}

        {showEmpty ? <CatalogEmptyState message={t("empty")} /> : null}

        {canSearch && data != null && resultCount > 0 ? (
          <CatalogResultSections
            data={data}
            kind={kind}
            sort={sort}
            isFollowing={displayIsFollowing}
            onToggleBusinessFollow={handleToggleBusinessFollow}
            onOpenItemDetail={handleOpenItemDetail}
            onToggleRequest={
              access.canAddToRequest ? handleToggleRequestForHit : undefined
            }
            isInRequest={access.canAddToRequest ? isHitInRequest : undefined}
            onToggleFavorite={
              access.canAddToFavorites || access.isGuest
                ? handleToggleFavoriteForHit
                : undefined
            }
            isFavorite={access.canAddToFavorites ? isHitFavorite : undefined}
            hasMore={hasMore}
            isLoadingMore={isLoadingMore}
            onLoadMore={loadMore}
            loadingMoreLabel={t("loadingMore")}
          />
        ) : null}

        {showBrowseLoading ? <CatalogResultGridSkeleton kind={kind} /> : null}

        {!canSearch && browseInfinite.isError ? (
          <p className="py-8 text-center text-sm text-destructive" role="alert">
            {t("error")}
          </p>
        ) : null}

        {showBrowseEmpty ? (
          <CatalogEmptyState message={t(browseEmptyKey(kind))} />
        ) : null}

        {showBrowse && browseData != null ? (
          <CatalogResultSections
            data={browseData}
            kind={kind}
            sort={sort}
            isFollowing={displayIsFollowing}
            onToggleBusinessFollow={handleToggleBusinessFollow}
            onOpenItemDetail={handleOpenItemDetail}
            onToggleRequest={
              access.canAddToRequest ? handleToggleRequestForHit : undefined
            }
            isInRequest={access.canAddToRequest ? isHitInRequest : undefined}
            onToggleFavorite={
              access.canAddToFavorites || access.isGuest
                ? handleToggleFavoriteForHit
                : undefined
            }
            isFavorite={access.canAddToFavorites ? isHitFavorite : undefined}
            hasMore={hasMore}
            isLoadingMore={isLoadingMore}
            onLoadMore={loadMore}
            loadingMoreLabel={t("loadingMore")}
          />
        ) : null}
      </div>

      <BusinessCatalogueItemDetailDialog
        businessId={catalogDetail?.businessId ?? 0}
        slug={catalogDetail?.slug ?? ""}
        businessName={catalogDetail?.businessName}
        entry={catalogDetail?.entry ?? null}
        open={catalogDetailOpen}
        onOpenChange={handleCatalogDetailOpenChange}
        openReviewsOnOpen={openReviewsOnOpen}
        focusReviewId={focusReviewId}
        formatCategory={formatCategory}
        onAddToFavorites={
          access.canAddToFavorites && catalogDetail
            ? handleAddToFavorites
            : undefined
        }
        onAddToRequest={
          access.canAddToRequest && catalogDetail
            ? handleAddToRequest
            : undefined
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

      <AnimatePresence>
        {showScrollTop ? (
          <motion.div
            key="catalog-scroll-top"
            initial={{ opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.92 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-20 right-5 z-50 sm:right-6"
          >
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="size-11 rounded-full border-neutral-300/80 bg-neutral-900 text-white shadow-lg hover:bg-neutral-800 hover:text-white"
              onClick={scrollToTop}
              aria-label={t("scrollToTop")}
            >
              <ArrowUp className="size-5" aria-hidden />
              <span className="sr-only">{t("scrollToTop")}</span>
            </Button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function CatalogGridCard({
  item,
  isFollowing,
  onToggleBusinessFollow,
  onOpenItemDetail,
  onToggleRequest,
  isInRequest,
  onToggleFavorite,
  isFavorite,
}: {
  item: CatalogGridItem;
  isFollowing: (slug: string) => boolean;
  onToggleBusinessFollow: (slug: string) => void;
  onOpenItemDetail: (hit: CatalogSearchItemHit) => void;
  onToggleRequest?: (hit: CatalogSearchItemHit) => void;
  isInRequest?: (hit: CatalogSearchItemHit) => boolean;
  onToggleFavorite?: (hit: CatalogSearchItemHit) => void;
  isFavorite?: (hit: CatalogSearchItemHit) => boolean;
}) {
  if (item.type === "business") {
    return (
      <CatalogSearchBusinessCard
        business={item.business}
        follow={{
          isFollowing: isFollowing(item.business.slug),
          onToggle: () => onToggleBusinessFollow(item.business.slug),
        }}
      />
    );
  }

  return (
    <CatalogSearchItemCard
      hit={item.hit}
      onSelect={() => onOpenItemDetail(item.hit)}
      requestAction={
        onToggleRequest && isInRequest
          ? {
              isInRequest: isInRequest(item.hit),
              onToggle: () => onToggleRequest(item.hit),
            }
          : undefined
      }
      favoriteAction={
        onToggleFavorite && isFavorite
          ? {
              isFavorite: isFavorite(item.hit),
              onToggle: () => onToggleFavorite(item.hit),
            }
          : undefined
      }
    />
  );
}

function CatalogResultGrid({
  items,
  gridClass,
  isFollowing,
  onToggleBusinessFollow,
  onOpenItemDetail,
  onToggleRequest,
  isInRequest,
  onToggleFavorite,
  isFavorite,
}: {
  items: CatalogGridItem[];
  gridClass: string;
  isFollowing: (slug: string) => boolean;
  onToggleBusinessFollow: (slug: string) => void;
  onOpenItemDetail: (hit: CatalogSearchItemHit) => void;
  onToggleRequest?: (hit: CatalogSearchItemHit) => void;
  isInRequest?: (hit: CatalogSearchItemHit) => boolean;
  onToggleFavorite?: (hit: CatalogSearchItemHit) => void;
  isFavorite?: (hit: CatalogSearchItemHit) => boolean;
}) {
  return (
    <ul className={cn(gridClass, "list-none p-0")}>
      {items.map((item) => (
        <li key={item.key} className={CATALOG_SEARCH_GRID_CELL_CLASS}>
          <CatalogGridCard
            item={item}
            isFollowing={isFollowing}
            onToggleBusinessFollow={onToggleBusinessFollow}
            onOpenItemDetail={onOpenItemDetail}
            onToggleRequest={onToggleRequest}
            isInRequest={isInRequest}
            onToggleFavorite={onToggleFavorite}
            isFavorite={isFavorite}
          />
        </li>
      ))}
    </ul>
  );
}

function CatalogLoadMoreSentinel({
  hasMore,
  isLoadingMore,
  onLoadMore,
  loadingMoreLabel,
}: {
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  loadingMoreLabel: string;
}) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!hasMore) return;
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting) return;
        if (isLoadingMore) return;
        onLoadMore();
      },
      { root: null, rootMargin: "320px", threshold: 0 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, isLoadingMore, onLoadMore]);

  if (!hasMore && !isLoadingMore) return null;

  return (
    <div
      ref={sentinelRef}
      className="flex min-h-12 items-center justify-center py-4"
      aria-live="polite"
    >
      {isLoadingMore ? (
        <>
          <Loader2
            className="size-5 animate-spin text-muted-foreground"
            aria-hidden
          />
          <span className="sr-only">{loadingMoreLabel}</span>
        </>
      ) : null}
    </div>
  );
}

function CatalogResultSections({
  data,
  kind,
  sort,
  isFollowing,
  onToggleBusinessFollow,
  onOpenItemDetail,
  onToggleRequest,
  isInRequest,
  onToggleFavorite,
  isFavorite,
  hasMore = false,
  isLoadingMore = false,
  onLoadMore,
  loadingMoreLabel,
}: {
  data: CatalogSearchResponse;
  kind: CatalogSearchKind;
  sort: CatalogResultSort;
  isFollowing: (slug: string) => boolean;
  onToggleBusinessFollow: (slug: string) => void;
  onOpenItemDetail: (hit: CatalogSearchItemHit) => void;
  onToggleRequest?: (hit: CatalogSearchItemHit) => void;
  isInRequest?: (hit: CatalogSearchItemHit) => boolean;
  onToggleFavorite?: (hit: CatalogSearchItemHit) => void;
  isFavorite?: (hit: CatalogSearchItemHit) => boolean;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
  loadingMoreLabel?: string;
}) {
  const t = useTranslations("home");
  const loadMoreFooter =
    onLoadMore && loadingMoreLabel ? (
      <CatalogLoadMoreSentinel
        hasMore={hasMore}
        isLoadingMore={isLoadingMore}
        onLoadMore={onLoadMore}
        loadingMoreLabel={loadingMoreLabel}
      />
    ) : null;

  if (kind !== "all") {
    const items = sortCatalogGridItems(buildCatalogGridItems(data), sort);
    return (
      <section className="space-y-4" aria-label={t(browseHeadingKey(kind))}>
        <CatalogResultGrid
          items={items}
          gridClass={catalogSearchGridClassForItems(items, kind)}
          isFollowing={isFollowing}
          onToggleBusinessFollow={onToggleBusinessFollow}
          onOpenItemDetail={onOpenItemDetail}
          onToggleRequest={onToggleRequest}
          isInRequest={isInRequest}
          onToggleFavorite={onToggleFavorite}
          isFavorite={isFavorite}
        />
        {loadMoreFooter}
      </section>
    );
  }

  const sections: Array<{
    id: string;
    titleKey: "sections.owners" | "sections.services" | "sections.products";
    items: CatalogGridItem[];
  }> = [];

  if (data.businesses.length > 0) {
    sections.push({
      id: "owners",
      titleKey: "sections.owners",
      items: data.businesses.map((business) => ({
        type: "business" as const,
        key: `b-${business.id}`,
        business,
      })),
    });
  }
  if (data.services.length > 0) {
    sections.push({
      id: "services",
      titleKey: "sections.services",
      items: data.services.map((hit) => ({
        type: "service" as const,
        key: `s-${hit.business.slug}-${hit.service.id}`,
        hit,
      })),
    });
  }
  if (data.products.length > 0) {
    sections.push({
      id: "products",
      titleKey: "sections.products",
      items: data.products.map((hit) => ({
        type: "product" as const,
        key: `p-${hit.business.slug}-${hit.product.id}`,
        hit,
      })),
    });
  }

  const sortedSections = sections.map((section) => ({
    ...section,
    items: sortCatalogGridItems(section.items, sort),
  }));

  return (
    <div className="space-y-8">
      {sortedSections.map((section) => (
        <section
          key={section.id}
          aria-labelledby={`catalog-section-${section.id}`}
          className="space-y-4"
        >
          <h2
            id={`catalog-section-${section.id}`}
            className="text-lg font-semibold tracking-tight text-foreground"
          >
            {t(section.titleKey)}
          </h2>
          <CatalogResultGrid
            items={section.items}
            gridClass={catalogSearchGridClassForItems(section.items, kind)}
            isFollowing={isFollowing}
            onToggleBusinessFollow={onToggleBusinessFollow}
            onOpenItemDetail={onOpenItemDetail}
            onToggleRequest={onToggleRequest}
            isInRequest={isInRequest}
            onToggleFavorite={onToggleFavorite}
            isFavorite={isFavorite}
          />
        </section>
      ))}
      {loadMoreFooter}
    </div>
  );
}

function CatalogBrowseKindToggle({
  value,
  onChange,
  labels,
  ariaLabel,
  className,
}: {
  value: CatalogBrowseKind;
  onChange: (value: CatalogBrowseKind) => void;
  labels: Record<CatalogBrowseKind, string>;
  ariaLabel: string;
  className?: string;
}) {
  const options = useMemo(
    () =>
      CATALOG_BROWSE_KINDS.map((kind) => ({
        value: kind,
        label: labels[kind],
      })),
    [labels],
  );

  return (
    <SegmentedControl
      value={value}
      onChange={onChange}
      options={options}
      ariaLabel={ariaLabel}
      className={className}
      compact
      stretch
    />
  );
}

function CatalogEmptyState({ message }: Readonly<{ message: string }>) {
  return (
    <div className="flex min-h-[calc(100dvh-14rem)] flex-col items-center justify-center gap-3 text-center">
      <div className="flex size-12 items-center justify-center rounded-full border border-border bg-muted/40 text-muted-foreground">
        <SearchX className="size-5" aria-hidden />
      </div>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

function SearchToolbar({
  input,
  onInputChange,
  searchLabel,
  searchPlaceholder,
  isLoading,
  loadingLabel,
  kind,
  sort,
  onSortChange,
  category,
  location,
  facetsLoading,
  categories,
  locations,
  popularLocations,
  onCategoryChange,
  onLocationChange,
  categoryLabel,
  categoryAllLabel,
  categoryEmptyLabel,
  categoryOtherLabel,
  categoryNotListedLabel,
  locationLabel,
  locationAllLabel,
  useCurrentLocationLabel,
  geolocationDeniedMessage,
  geolocationFailedMessage,
  reverseGeocodeFailedMessage,
  pickOnMapLabel,
  mapDialogTitle,
  mapDialogHint,
  mapDialogWarning,
  mapBusinesses,
  filtersToggleLabel,
  clearAllLabel,
  clearShortLabel,
  onClearAll,
  onKindChange,
  browseKindLabels,
  browseKindAriaLabel,
}: {
  input: string;
  onInputChange: (value: string) => void;
  searchLabel: string;
  searchPlaceholder: string;
  isLoading: boolean;
  loadingLabel: string;
  kind: CatalogBrowseKind;
  sort: CatalogResultSort;
  onSortChange: (value: CatalogResultSort) => void;
  onKindChange: (value: CatalogBrowseKind) => void;
  browseKindLabels: Record<CatalogBrowseKind, string>;
  browseKindAriaLabel: string;
  category: string[];
  location: string[];
  facetsLoading: boolean;
  categories: string[];
  locations: string[];
  popularLocations: string[];
  onCategoryChange: (value: string[]) => void;
  onLocationChange: (value: string[]) => void;
  categoryLabel: string;
  categoryAllLabel: string;
  categoryEmptyLabel: string;
  categoryOtherLabel: string;
  categoryNotListedLabel: string;
  locationLabel: string;
  locationAllLabel: string;
  useCurrentLocationLabel: string;
  geolocationDeniedMessage: string;
  geolocationFailedMessage: string;
  reverseGeocodeFailedMessage: string;
  pickOnMapLabel: string;
  mapDialogTitle: string;
  mapDialogHint: string;
  mapDialogWarning: string;
  mapBusinesses: Array<{
    id: number;
    slug: string;
    name: string;
    address: string;
  }>;
  filtersToggleLabel: string;
  clearAllLabel: string;
  clearShortLabel: string;
  onClearAll: () => void;
}) {
  const t = useTranslations("home");
  const tReviews = useTranslations("business.reviews");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const trimmedInput = input.trim();

  const filterFieldsProps = {
    category,
    location,
    onCategoryChange,
    onLocationChange,
    categories,
    locations,
    popularLocations,
    facetsLoading,
    categoryLabel,
    categoryAllLabel,
    categoryEmptyLabel,
    categoryOtherLabel,
    categoryNotListedLabel,
    locationLabel,
    locationAllLabel,
    useCurrentLocationLabel,
    geolocationDeniedMessage,
    geolocationFailedMessage,
    reverseGeocodeFailedMessage,
    pickOnMapLabel,
    mapDialogTitle,
    mapDialogHint,
    mapDialogWarning,
    mapBusinesses,
  };

  const hasActiveSearchOrFilters =
    trimmedInput !== "" ||
    kind !== "businesses" ||
    sort !== "newest" ||
    category.length > 0 ||
    location.length > 0;

  const activeFilterCount =
    (category.length > 0 ? 1 : 0) + (location.length > 0 ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0;

  return (
    <div className="flex w-full min-w-0 flex-col gap-2 rounded-lg border border-border bg-card p-2.5 shadow-xs">
      <div className="flex min-w-0 items-center gap-2">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">{searchLabel}</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id="catalog-search"
            name="q"
            type="search"
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-9 w-full border-0 bg-transparent pl-9 pr-2 shadow-none focus-visible:ring-0"
            autoComplete="off"
          />
        </label>

        {isLoading ? (
          <span
            className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground"
            role="status"
            aria-live="polite"
          >
            <Loader2 className="size-4 animate-spin" aria-hidden />
            <span className="sr-only">{loadingLabel}</span>
            <Skeleton className="hidden h-3 w-20 rounded-full sm:block" aria-hidden />
          </span>
        ) : null}

        {hasActiveSearchOrFilters ? (
          <CatalogClearButton
            onClick={onClearAll}
            ariaLabel={clearAllLabel}
            label={clearShortLabel}
          />
        ) : null}
      </div>

      <div className="flex min-w-0 items-center gap-2 lg:hidden">
        <CatalogFiltersMenu
          open={filtersOpen}
          onOpenChange={setFiltersOpen}
          toggleLabel={filtersToggleLabel}
          activeFilterCount={activeFilterCount}
          {...filterFieldsProps}
        />
        <CatalogBrowseKindToggle
          value={kind}
          onChange={onKindChange}
          labels={browseKindLabels}
          ariaLabel={browseKindAriaLabel}
          className="min-w-0 flex-1"
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-9 w-9 shrink-0"
              aria-label={tReviews("sortLabel")}
            >
              <ArrowUpDown className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[11rem]">
            <DropdownMenuRadioGroup
              value={sort}
              onValueChange={(value) =>
                onSortChange(value as CatalogResultSort)
              }
            >
              <DropdownMenuRadioItem value="newest">
                {tReviews("sortNewest")}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="highest">
                {tReviews("sortHighest")}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="lowest">
                {tReviews("sortLowest")}
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="hidden min-w-0 items-center gap-2 lg:flex">
        <div className="flex shrink-0 items-center gap-1.5">
          <CatalogFilterFields {...filterFieldsProps} layout="inline" />
        </div>
        <CatalogBrowseKindToggle
          value={kind}
          onChange={onKindChange}
          labels={browseKindLabels}
          ariaLabel={browseKindAriaLabel}
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-9 w-9 shrink-0"
              aria-label={tReviews("sortLabel")}
            >
              <ArrowUpDown className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[11rem]">
            <DropdownMenuRadioGroup
              value={sort}
              onValueChange={(value) =>
                onSortChange(value as CatalogResultSort)
              }
            >
              <DropdownMenuRadioItem value="newest">
                {tReviews("sortNewest")}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="highest">
                {tReviews("sortHighest")}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="lowest">
                {tReviews("sortLowest")}
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {hasActiveFilters ? (
        <p className="text-xs text-muted-foreground lg:hidden">
          {t("filters.activeCount", { count: activeFilterCount })}
        </p>
      ) : null}
    </div>
  );
}
