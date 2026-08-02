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
  type CatalogToolbarBrowseKind,
} from "@/domains/business/components/catalog-search-toolbar";
import {
  buildHomeCatalogSearchQuery,
  parseMultiValueParam,
} from "@/domains/business/lib/catalog-filters";
import { listCatalogFacetCategories } from "@/domains/business/business-categories";
import { canonicalizeBusinessCategory } from "@/domains/business/lib/canonicalize-business-category";
import { useBusinessCategoryLabelResolver } from "@/domains/business/hooks/use-business-category-label";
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
import { buildCatalogItemDeepLinkHrefFromHit } from "@/domains/business/lib/catalog-item-deep-link";
import { BusinessCatalogueItemDetailDialog } from "@/domains/business/components/business-catalogue-item-detail-dialog";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { usePathname, useRouter } from "@/shared/i18n/navigation";
import { useSearchParams } from "next/navigation";
import {
  useHomeMobileChromeMenu,
  useHomeMobileToolbarSlot,
} from "@/domains/marketing/components/home-mobile-chrome-context";
import { ShellMobileHeaderBrandLogo } from "@/shared/components/shell-mobile-header";
import { normalizeCatalogCurrency } from "@/domains/business/lib/catalog-currencies";

const SEARCH_DEBOUNCE_MS = 350;
const SCROLL_TO_TOP_THRESHOLD_PX = 520;
const SHELL_HEADER_SELECTOR = "[data-shell-header]";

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
  category: string[];
  location: string[];
} {
  return {
    input: searchParams.get("q") ?? "",
    kind: parseCatalogKindParam(searchParams.get("kind")),
    category: [
      ...new Set(
        parseMultiValueParam(searchParams, "category").map((value) =>
          canonicalizeBusinessCategory(value),
        ),
      ),
    ],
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
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const initialSearchState = parseHomeSearchState(searchParams);
  const [input, setInput] = useState(initialSearchState.input);
  const [debounced, setDebounced] = useState("");
  const [kind, setKind] = useState<CatalogBrowseKind>(initialSearchState.kind);
  const [category, setCategory] = useState<string[]>(initialSearchState.category);
  const [location, setLocation] = useState<string[]>(initialSearchState.location);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [shellHeaderGone, setShellHeaderGone] = useState(false);
  const scrollTopPortalReady = typeof document !== "undefined";
  const [catalogDetail, setCatalogDetail] =
    useState<CatalogItemDetailTarget | null>(null);
  const [catalogDetailOpen, setCatalogDetailOpen] = useState(false);
  const deepLinkResolvedRef = useRef(false);

  const formatCategory = useBusinessCategoryLabelResolver();

  const handleOpenItemDetail = useCallback((hit: CatalogSearchItemHit) => {
    router.push(buildCatalogItemDeepLinkHrefFromHit(hit));
  }, [router]);

  const handleCatalogDetailOpenChange = useCallback((open: boolean) => {
    setCatalogDetailOpen(open);
    if (!open) {
      setCatalogDetail(null);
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
      category,
      location,
    });
    replaceBrowserUrl(nextQuery);
  }, [category, input, kind, location]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const syncFromUrl = () => {
      const nextState = parseHomeSearchState(
        new URLSearchParams(window.location.search),
      );
      setInput(nextState.input);
      setDebounced(nextState.input);
      setKind(nextState.kind);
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

  useEffect(() => {
    const header = document.querySelector(SHELL_HEADER_SELECTOR);
    if (!header) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const gone = !entry?.isIntersecting;
        setShellHeaderGone((current) => (current === gone ? current : gone));
      },
      { threshold: 0 },
    );
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  const resetCatalogSearch = useCallback(() => {
    setInput("");
    setDebounced("");
    setKind("businesses");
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
    const itemKind = itemKindRaw as "service" | "product";
    const itemId = Number.parseInt(itemIdRaw ?? "", 10);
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

  /** Skeleton grid only while preloading — no toolbar “Loading” spinner. */
  const toolbarLoading = false;
  const hasActiveSearchOrFilters =
    input.trim() !== "" ||
    kind !== "businesses" ||
    category.length > 0 ||
    location.length > 0;
  const homeMobileToolbarSlot = useHomeMobileToolbarSlot();
  const homeMobileMenu = useHomeMobileChromeMenu();
  const [isLgUp, setIsLgUp] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsLgUp(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const catalogToolbarProps = useMemo(() => {
    const browseKindLabels: Record<CatalogBrowseKind, string> = {
      businesses: t("filters.typePages"),
      services: t("filters.typeServices"),
      products: t("filters.typeProducts"),
    };
    const businessesForLocationMap = canSearch
      ? (data?.businesses ?? [])
      : (browseData?.businesses ?? []);

    return {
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
        categories: listCatalogFacetCategories(),
        locations: facets?.locations ?? [],
        popularLocations: facets?.popularLocations ?? [],
        facetsLoading,
        categoryLabel: t("filters.categoryLabel"),
        categoryAllLabel: t("filters.categoryAll"),
        categoryEmptyLabel: t("filters.categoryEmpty"),
        categoryOtherLabel: t("filters.categoryOther"),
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
      onKindChange: setKind,
      browseKindLabels,
      browseKindAriaLabel: t("filters.typeLabel"),
    };
  }, [
    browseData?.businesses,
    canSearch,
    category,
    data?.businesses,
    facets?.locations,
    facets?.popularLocations,
    facetsLoading,
    hasActiveSearchOrFilters,
    input,
    kind,
    location,
    resetCatalogSearch,
    t,
    toolbarLoading,
  ]);

  const mobileHomeToolbar = useMemo(
    () => (
      <CatalogSearchToolbar
        {...catalogToolbarProps}
        inputId="catalog-search-mobile"
        variant="unified"
        embedKindInFilters
        leadingSlot={<ShellMobileHeaderBrandLogo />}
        trailingSlot={!isLgUp ? homeMobileMenu : null}
      />
    ),
    [catalogToolbarProps, homeMobileMenu, isLgUp],
  );

  useEffect(() => {
    if (!homeMobileToolbarSlot) return;
    homeMobileToolbarSlot.setToolbar(mobileHomeToolbar);
  }, [homeMobileToolbarSlot, mobileHomeToolbar]);

  /** When the shell header scrolls away, put the nav menu at the far right of the sticky search bar. */
  const desktopTrailingSlot =
    isLgUp && shellHeaderGone ? homeMobileMenu : null;

  return (
    <div className="mx-auto w-full max-w-none">
      <div
        className="sticky top-0 z-30 isolate -mx-3 mb-2 hidden w-[calc(100%+1.5rem)] border-b border-border/60 bg-background/90 px-3 pb-2 pt-2 backdrop-blur-sm supports-[backdrop-filter]:bg-background/75 md:-mx-5 md:w-[calc(100%+2.5rem)] md:px-5 lg:block"
        role="search"
        aria-label={t("searchLabel")}
      >
        <CatalogSearchToolbar
          {...catalogToolbarProps}
          inputId="catalog-search"
          trailingSlot={desktopTrailingSlot}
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
            onOpenItemDetail={handleOpenItemDetail}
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
            onOpenItemDetail={handleOpenItemDetail}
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
        formatCategory={formatCategory}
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
  onOpenItemDetail,
}: {
  item: CatalogGridItem;
  priority?: boolean;
  fetchPriority?: "high" | "low" | "auto";
  loading?: "eager" | "lazy";
  onOpenItemDetail: (hit: CatalogSearchItemHit) => void;
}) {
  if (item.type === "business") {
    return (
      <CatalogSearchBusinessCard
        business={item.business}
        priority={priority}
        fetchPriority={fetchPriority}
        loading={loading}
      />
    );
  }

  return (
    <CatalogSearchItemCard
      hit={item.hit}
      priority={priority}
      fetchPriority={fetchPriority}
      loading={loading}
      onSelect={() => onOpenItemDetail(item.hit)}
    />
  );
}

function CatalogResultGrid({
  items,
  gridClass,
  onOpenItemDetail,
}: {
  items: CatalogGridItem[];
  gridClass: string;
  onOpenItemDetail: (hit: CatalogSearchItemHit) => void;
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
            onOpenItemDetail={onOpenItemDetail}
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
  onOpenItemDetail,
  hasMore = false,
  isLoadingMore = false,
  onLoadMore,
  loadingMoreLabel,
}: {
  data: CatalogSearchResponse;
  kind: CatalogSearchKind;
  onOpenItemDetail: (hit: CatalogSearchItemHit) => void;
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
    const items = buildCatalogGridItems(data);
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
          onOpenItemDetail={onOpenItemDetail}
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

  return (
    <div className="space-y-8">
      {sections.map((section) => (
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
            onOpenItemDetail={onOpenItemDetail}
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
