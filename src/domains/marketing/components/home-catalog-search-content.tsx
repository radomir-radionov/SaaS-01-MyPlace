"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import { CatalogResultGridSkeleton } from "@/domains/business/components/catalog-search-card-skeleton";
import { CatalogSearchBusinessCard } from "@/domains/business/components/catalog-search-business-card";
import { CatalogSearchItemCard } from "@/domains/business/components/catalog-search-item-card";
import {
  CatalogSearchToolbar,
  type CatalogResultSort,
  type CatalogToolbarBrowseKind,
} from "@/domains/business/components/catalog-search-toolbar";
import {
  buildHomeCatalogSearchQuery,
  parseMultiValueParam,
} from "@/domains/business/lib/catalog-filters";
import { replaceBrowserUrl } from "@/shared/lib/replace-browser-url";
import {
  CATALOG_SEARCH_BUSINESS_GRID_CLASS,
  CATALOG_SEARCH_GRID_CELL_CLASS,
  CATALOG_SEARCH_ITEM_GRID_CLASS,
  CATALOG_LCP_PRIORITY_CARD_COUNT,
  CATALOG_LCP_FETCH_PRIORITY_INDEX,
} from "@/domains/business/components/business-catalogue-grid";
import {
  mergeCatalogSearchPages,
  useCatalogFacets,
  useInfiniteCatalogPages,
  useInfiniteCatalogSearch,
} from "@/domains/business/queries";
import { cn } from "@/shared/lib/utils";
import {
  CATALOG_SEARCH_QUERY_MIN,
  CATALOG_HOME_PAGE_SIZE,
  type CatalogSearchKind,
  type CatalogSearchProductHit,
  type CatalogSearchResponse,
  type CatalogSearchServiceHit,
} from "@/domains/business/schemas/catalog-search";
import type { Product, Service } from "@/domains/business/schemas";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Loader2, SearchX } from "lucide-react";
import { toast } from "sonner";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { buildCatalogItemDeepLinkHrefFromHit } from "@/domains/business/lib/catalog-item-deep-link";
import { buildExploreLocationHref } from "@/domains/business/lib/explore-slug";
import { catalogSearchHitToCatalogueItem } from "@/domains/business/catalog-search-hit";
import { BusinessCatalogueItemDetailDialog } from "@/domains/business/components/business-catalogue-item-detail-dialog";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { useBusinessFollows } from "@/domains/business/hooks/use-business-follows";
import { useClientFavorites } from "@/domains/business/hooks/use-client-favorites";
import { useClientRequests } from "@/domains/business/hooks/use-client-requests";
import { useOwnedBusinesses } from "@/domains/business/hooks/use-owned-businesses";
import {
  isOwnBusinessSlug,
  isOwnCatalogItem,
} from "@/domains/business/lib/consumer-ownership";
import { Link, usePathname, useRouter } from "@/shared/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { CatalogHeroGnawEdges } from "@/domains/marketing/components/catalog-hero-gnaw-edges";
import {
  useHomeMobileChromeMenu,
  useHomeMobileToolbarSlot,
} from "@/domains/marketing/components/home-mobile-chrome-context";
import { AppLogo } from "@/shared/components/app-logo";
import { normalizeCatalogCurrency } from "@/domains/business/lib/catalog-currencies";
import { Skeleton } from "@/shared/components/ui/skeleton";

const SEARCH_DEBOUNCE_MS = 350;
const SCROLL_TO_TOP_THRESHOLD_PX = 520;

/** Home browse/search modes (no combined “all” tab). */
const CATALOG_BROWSE_KINDS = [
  "businesses",
  "services",
  "products",
] as const satisfies readonly CatalogSearchKind[];

type CatalogBrowseKind = CatalogToolbarBrowseKind;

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

function parseHomeSearchState(
  searchParams: Pick<URLSearchParams, "get" | "getAll">,
): {
  input: string;
  kind: CatalogBrowseKind;
  sort: CatalogResultSort;
  category: string[];
  location: string[];
} {
  return {
    input: searchParams.get("q") ?? "",
    kind: parseCatalogKindParam(searchParams.get("kind")),
    sort: parseCatalogSortParam(searchParams.get("sort")),
    category: parseMultiValueParam(searchParams, "category"),
    location: parseMultiValueParam(searchParams, "location"),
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
  const tExplore = useTranslations("home.explore");
  const tBusiness = useTranslations("business");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const initialSearchState = parseHomeSearchState(searchParams);
  const access = useConsumerAccess();
  const { businessIds: ownedBusinessIds, slugs: ownedSlugs } =
    useOwnedBusinesses();
  const clientFavorites = useClientFavorites();
  const clientRequests = useClientRequests();
  const { isFollowing, toggleFollow } = useBusinessFollows();

  const canFollowSlug = useCallback(
    (slug: string) => access.canFollowBusiness && !isOwnBusinessSlug(ownedSlugs, slug),
    [access.canFollowBusiness, ownedSlugs],
  );

  const canShopCatalogItem = useCallback(
    (entry: CatalogueItem) => !isOwnCatalogItem(ownedBusinessIds, entry),
    [ownedBusinessIds],
  );

  const canShopHit = useCallback(
    (hit: CatalogSearchItemHit) =>
      canShopCatalogItem(catalogSearchHitToCatalogueItem(hit)),
    [canShopCatalogItem],
  );

  /** localStorage persists after sign-out — only show “following” UI when the session may use it. */
  const displayIsFollowing = useCallback(
    (slug: string) => canFollowSlug(slug) && isFollowing(slug),
    [canFollowSlug, isFollowing],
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
      if (!canShopCatalogItem(entry)) {
        toast.error(tBusiness("toast.ownListingActionNotAllowed"));
        return;
      }
      if (clientFavorites.isFavorite(entry)) {
        clientFavorites.removeFromFavorites(entry);
        return;
      }
      clientFavorites.addToFavorites(entry);
    },
    [
      access.canAddToFavorites,
      access.isGuest,
      canShopCatalogItem,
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
      if (!canShopCatalogItem(entry)) {
        toast.error(tBusiness("toast.ownListingActionNotAllowed"));
        return;
      }
      if (clientRequests.isInRequest(entry)) {
        clientRequests.removeFromRequest(entry);
        toast.success(tBusiness("catalogue.removedFromRequest"));
        return;
      }
      clientRequests.addToRequest(entry);
      toast.success(tBusiness("catalogue.addedToRequest"));
    },
    [access.canAddToRequest, access.isGuest, canShopCatalogItem, clientRequests, router, tBusiness],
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
      if (!canFollowSlug(slug)) {
        if (isOwnBusinessSlug(ownedSlugs, slug)) {
          toast.error(tBusiness("toast.ownListingActionNotAllowed"));
        } else {
          toast.error(tBusiness("toast.followNotAllowed"));
        }
        return;
      }
      toggleFollow(slug);
    },
    [access.isGuest, canFollowSlug, ownedSlugs, router, tBusiness, toggleFollow],
  );

  const [input, setInput] = useState(initialSearchState.input);
  const [debounced, setDebounced] = useState("");
  const [kind, setKind] = useState<CatalogBrowseKind>(initialSearchState.kind);
  const [sort, setSort] = useState<CatalogResultSort>(initialSearchState.sort);
  const [category, setCategory] = useState<string[]>(initialSearchState.category);
  const [location, setLocation] = useState<string[]>(initialSearchState.location);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollTopPortalReady = typeof document !== "undefined";
  const [catalogDetail, setCatalogDetail] =
    useState<CatalogItemDetailTarget | null>(null);
  const [catalogDetailOpen, setCatalogDetailOpen] = useState(false);
  const [openReviewsOnOpen, setOpenReviewsOnOpen] = useState(false);
  const [focusReviewId, setFocusReviewId] = useState<number | null>(null);
  const deepLinkResolvedRef = useRef(false);

  const formatCategory = useCallback((category: string) => category, []);

  const handleOpenItemDetail = useCallback((hit: CatalogSearchItemHit) => {
    router.push(buildCatalogItemDeepLinkHrefFromHit(hit));
  }, [router]);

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

    const nextQuery = buildHomeCatalogSearchQuery({
      input,
      kind,
      sort,
      category,
      location,
    });
    replaceBrowserUrl(nextQuery);
  }, [category, input, kind, location, sort]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const syncFromUrl = () => {
      const nextState = parseHomeSearchState(
        new URLSearchParams(window.location.search),
      );
      setInput(nextState.input);
      setDebounced(nextState.input);
      setKind(nextState.kind);
      setSort(nextState.sort);
      setCategory(nextState.category);
      setLocation(nextState.location);
    };

    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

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
  const catalogSkeletonCount = CATALOG_HOME_PAGE_SIZE;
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
  const hasActiveSearchOrFilters =
    input.trim() !== "" ||
    kind !== "businesses" ||
    sort !== "newest" ||
    category.length > 0 ||
    location.length > 0;
  const sortLabels = {
    newest: tBusiness("reviews.sortNewest"),
    highest: tBusiness("reviews.sortHighest"),
    lowest: tBusiness("reviews.sortLowest"),
  };
  const homeMobileMenu = useHomeMobileChromeMenu();
  const homeMobileToolbarSlot = useHomeMobileToolbarSlot();

  const catalogToolbarProps = {
    input,
    onInputChange: setInput,
    searchLabel: t("searchLabel"),
    searchPlaceholder: t("searchPlaceholder"),
    isLoading: toolbarLoading,
    loadingLabel: t("loading"),
    showCategoryLocation: true as const,
    filterFields: {
      category,
      location,
      onCategoryChange: setCategory,
      onLocationChange: setLocation,
      categories: facets?.categories ?? [],
      locations: facets?.locations ?? [],
      popularLocations: facets?.popularLocations ?? [],
      facetsLoading,
      categoryLabel: t("filters.categoryLabel"),
      categoryAllLabel: t("filters.categoryAll"),
      categoryEmptyLabel: t("filters.categoryEmpty"),
      categoryOtherLabel: t("filters.categoryOther"),
      categoryNotListedLabel: t("filters.categoryNotListed"),
      locationLabel: t("filters.locationLabel"),
      locationAllLabel: t("filters.locationAll"),
      useCurrentLocationLabel: t("filters.locationUseCurrent"),
      geolocationDeniedMessage: t("filters.locationGeolocationDenied"),
      geolocationFailedMessage: t("filters.locationGeolocationFailed"),
      reverseGeocodeFailedMessage: t("filters.locationReverseGeocodeFailed"),
      pickOnMapLabel: t("filters.locationPickOnMap"),
      mapDialogTitle: t("filters.locationMapDialogTitle"),
      mapDialogHint: t("filters.locationMapDialogHint"),
      mapDialogWarning: t("filters.locationMapDialogWarning"),
      mapBusinesses: businessesForLocationMap,
    },
    filtersToggleLabel: t("filters.toggle"),
    clearAllLabel: t("filters.clearAll"),
    clearShortLabel: t("filters.clearShort"),
    onClearAll: resetCatalogSearch,
    hasActiveSearchOrFilters,
    showKindToggle: true as const,
    kind,
    sort,
    onSortChange: setSort,
    onKindChange: setKind,
    browseKindLabels,
    browseKindAriaLabel: t("filters.typeLabel"),
    sortAriaLabel: tBusiness("reviews.sortLabel"),
    sortLabels,
  };

  const mobileHomeToolbar = useMemo(
    () => (
      <CatalogSearchToolbar
        {...catalogToolbarProps}
        inputId="catalog-search-mobile"
        variant="unified"
        embedKindInFilters
        embedSortInFilters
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

  useEffect(() => {
    if (!homeMobileToolbarSlot) return;
    homeMobileToolbarSlot.setToolbar(mobileHomeToolbar);
    return () => homeMobileToolbarSlot.setToolbar(null);
  }, [homeMobileToolbarSlot, mobileHomeToolbar]);

  return (
    <div className="mx-auto w-full max-w-none">
      <div className="relative -mx-3 mb-2 hidden w-[calc(100%+1.5rem)] sm:-mt-3 sm:block md:-mx-5 md:w-[calc(100%+2.5rem)]">
        <div className="relative overflow-hidden border-b border-white/15">
          <CatalogHeroGnawEdges />

          <div className="relative z-[2] px-5 py-5 text-center min-[375px]:px-7 sm:px-14 sm:py-12 md:px-20 md:py-14">
            <h1 className="text-balance font-heading text-xl font-bold leading-tight tracking-tight text-white min-[375px]:text-2xl sm:text-3xl md:text-4xl">
              {t("titleBefore")}{" "}
              <span className="font-extrabold text-white">
                {t("titleHighlight")}
              </span>
              {t("titleAfter") ? (
                <span className="text-white"> {t("titleAfter")}</span>
              ) : null}
            </h1>

            <p className="mx-auto mt-3 hidden max-w-2xl text-sm leading-relaxed text-white/80 min-[375px]:text-base sm:block md:mt-4 md:text-lg">
              {t("subtitle")}
            </p>

            {facetsLoading || (facets?.exploreCities.length ?? 0) > 0 ? (
              <div
                className="mx-auto mt-5 hidden max-w-2xl sm:block"
                aria-busy={facetsLoading}
              >
                <p className="text-xs font-medium uppercase tracking-wide text-white/60">
                  {tExplore("popularLocationsLabel")}
                </p>
                <ul className="mt-2 flex flex-wrap justify-center gap-2">
                  {facetsLoading
                    ? (
                        <li>
                          <span
                            className="inline-flex rounded-full border border-white/25 bg-white/10 px-3 py-1.5"
                            aria-hidden
                          >
                            <Skeleton className="h-5 w-16 rounded-full bg-white/20" />
                          </span>
                        </li>
                      )
                    : facets!.exploreCities.map((place) => (
                        <li key={place}>
                          <Link
                            href={buildExploreLocationHref(place)}
                            className="inline-flex rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-sm text-white transition-colors hover:border-white/50 hover:bg-white/20"
                          >
                            {place}
                          </Link>
                        </li>
                      ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div
        className="sticky top-0 z-20 isolate -mx-3 mb-2 hidden w-[calc(100%+1.5rem)] border-b border-border/60 bg-background/90 px-3 pb-2 pt-2 backdrop-blur-sm supports-[backdrop-filter]:bg-background/75 md:-mx-5 md:w-[calc(100%+2.5rem)] md:px-5 lg:block"
        role="search"
        aria-label={t("searchLabel")}
      >
        <CatalogSearchToolbar
          {...catalogToolbarProps}
          inputId="catalog-search"
        />
      </div>

      <div className="space-y-5 sm:space-y-6 lg:space-y-7">
        {showLoading ? (
          <CatalogResultGridSkeleton kind={kind} count={catalogSkeletonCount} />
        ) : null}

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
            canFollowSlug={canFollowSlug}
            canShopHit={canShopHit}
            hasMore={hasMore}
            isLoadingMore={isLoadingMore}
            onLoadMore={loadMore}
            loadingMoreLabel={t("loadingMore")}
          />
        ) : null}

        {showBrowseLoading ? (
          <CatalogResultGridSkeleton kind={kind} count={catalogSkeletonCount} />
        ) : null}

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
            canFollowSlug={canFollowSlug}
            canShopHit={canShopHit}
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
          access.canAddToFavorites &&
          catalogDetail &&
          canShopCatalogItem(catalogDetail.entry)
            ? handleAddToFavorites
            : undefined
        }
        onAddToRequest={
          access.canAddToRequest &&
          catalogDetail &&
          canShopCatalogItem(catalogDetail.entry)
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

      {scrollTopPortalReady
        ? createPortal(
            <AnimatePresence>
              {showScrollTop ? (
                <motion.div
                  key="catalog-scroll-top"
                  initial={{ opacity: 0, y: 12, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 12, scale: 0.92 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="pointer-events-none fixed inset-x-0 bottom-[max(5rem,env(safe-area-inset-bottom))] z-50 flex justify-end px-5 sm:bottom-[max(5.5rem,env(safe-area-inset-bottom))] sm:px-6"
                >
                  <Button
                    type="button"
                    size="icon"
                    variant="gradient"
                    className="pointer-events-auto size-11 rounded-full"
                    onClick={scrollToTop}
                    aria-label={t("scrollToTop")}
                  >
                    <ArrowUp className="size-5" aria-hidden />
                    <span className="sr-only">{t("scrollToTop")}</span>
                  </Button>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </div>
  );
}

function CatalogGridCard({
  item,
  priority = false,
  fetchPriority,
  loading,
  isFollowing,
  onToggleBusinessFollow,
  onOpenItemDetail,
  onToggleRequest,
  isInRequest,
  onToggleFavorite,
  isFavorite,
  canFollowSlug,
  canShopHit,
}: {
  item: CatalogGridItem;
  priority?: boolean;
  fetchPriority?: "high" | "low" | "auto";
  loading?: "eager" | "lazy";
  isFollowing: (slug: string) => boolean;
  onToggleBusinessFollow: (slug: string) => void;
  onOpenItemDetail: (hit: CatalogSearchItemHit) => void;
  onToggleRequest?: (hit: CatalogSearchItemHit) => void;
  isInRequest?: (hit: CatalogSearchItemHit) => boolean;
  onToggleFavorite?: (hit: CatalogSearchItemHit) => void;
  isFavorite?: (hit: CatalogSearchItemHit) => boolean;
  canFollowSlug?: (slug: string) => boolean;
  canShopHit?: (hit: CatalogSearchItemHit) => boolean;
}) {
  if (item.type === "business") {
    const showFollow = canFollowSlug?.(item.business.slug) ?? true;
    return (
      <CatalogSearchBusinessCard
        business={item.business}
        priority={priority}
        fetchPriority={fetchPriority}
        loading={loading}
        follow={
          showFollow
            ? {
                isFollowing: isFollowing(item.business.slug),
                onToggle: () => onToggleBusinessFollow(item.business.slug),
              }
            : undefined
        }
      />
    );
  }

  const showShopActions = canShopHit?.(item.hit) ?? true;

  return (
    <CatalogSearchItemCard
      hit={item.hit}
      priority={priority}
      fetchPriority={fetchPriority}
      loading={loading}
      onSelect={() => onOpenItemDetail(item.hit)}
      requestAction={
        showShopActions && onToggleRequest && isInRequest
          ? {
              isInRequest: isInRequest(item.hit),
              onToggle: () => onToggleRequest(item.hit),
            }
          : undefined
      }
      favoriteAction={
        showShopActions && onToggleFavorite && isFavorite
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
  canFollowSlug,
  canShopHit,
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
  canFollowSlug?: (slug: string) => boolean;
  canShopHit?: (hit: CatalogSearchItemHit) => boolean;
}) {
  return (
    <ul className={cn(gridClass, "list-none p-0")}>
      {items.map((item, index) => (
        <li key={item.key} className={CATALOG_SEARCH_GRID_CELL_CLASS}>
          <CatalogGridCard
            item={item}
            priority={index === CATALOG_LCP_FETCH_PRIORITY_INDEX}
            fetchPriority={
              index === CATALOG_LCP_FETCH_PRIORITY_INDEX ? "high" : undefined
            }
            loading={
              index > CATALOG_LCP_FETCH_PRIORITY_INDEX &&
              index < CATALOG_LCP_PRIORITY_CARD_COUNT
                ? "eager"
                : undefined
            }
            isFollowing={isFollowing}
            onToggleBusinessFollow={onToggleBusinessFollow}
            onOpenItemDetail={onOpenItemDetail}
            onToggleRequest={onToggleRequest}
            isInRequest={isInRequest}
            onToggleFavorite={onToggleFavorite}
            isFavorite={isFavorite}
            canFollowSlug={canFollowSlug}
            canShopHit={canShopHit}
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
  canFollowSlug,
  canShopHit,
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
  canFollowSlug?: (slug: string) => boolean;
  canShopHit?: (hit: CatalogSearchItemHit) => boolean;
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
      <section
        className="space-y-4"
        aria-labelledby={`catalog-browse-${kind}`}
      >
        <h2 id={`catalog-browse-${kind}`} className="sr-only">
          {t(browseHeadingKey(kind))}
        </h2>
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
          canFollowSlug={canFollowSlug}
          canShopHit={canShopHit}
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
            canFollowSlug={canFollowSlug}
            canShopHit={canShopHit}
          />
        </section>
      ))}
      {loadMoreFooter}
    </div>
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
