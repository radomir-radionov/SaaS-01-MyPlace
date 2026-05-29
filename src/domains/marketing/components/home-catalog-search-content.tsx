"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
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
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Loader2, Search, X } from "lucide-react";
import { toast } from "sonner";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { catalogSearchHitToCatalogueItem } from "@/domains/business/catalog-search-hit";
import { BusinessCatalogueItemDetailDialog } from "@/domains/business/components/business-catalogue-item-detail-dialog";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { useBusinessFollows } from "@/domains/business/hooks/use-business-follows";
import { useClientCart } from "@/domains/business/hooks/use-client-cart";
import { useClientRequests } from "@/domains/business/hooks/use-client-requests";
import { useRouter } from "@/shared/i18n/navigation";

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
  | { type: "business"; key: string; business: CatalogSearchResponse["businesses"][number] }
  | { type: "service"; key: string; hit: CatalogSearchResponse["services"][number] }
  | { type: "product"; key: string; hit: CatalogSearchResponse["products"][number] };

type CatalogItemDetailTarget = Readonly<{
  entry: CatalogueItem;
  businessId: number;
  slug: string;
  businessName: string;
}>;

type CatalogSearchItemHit =
  | CatalogSearchResponse["services"][number]
  | CatalogSearchResponse["products"][number];

function catalogSearchGridClassForItems(
  items: CatalogGridItem[],
  kind: CatalogSearchKind,
): string {
  if (kind === "services" || kind === "products") return CATALOG_SEARCH_ITEM_GRID_CLASS;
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
  return (
    data.businesses.length + data.services.length + data.products.length
  );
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
  const clientCart = useClientCart();
  const clientRequests = useClientRequests();
  const { isFollowing, toggleFollow } = useBusinessFollows();

  /** localStorage persists after sign-out — only show “following” UI when the session may use it. */
  const displayIsFollowing = useCallback(
    (slug: string) =>
      access.canFollowBusiness && isFollowing(slug),
    [access.canFollowBusiness, isFollowing],
  );

  const handleAddToCart = useCallback(
    (entry: CatalogueItem) => {
      if (!access.canAddToCart) {
        if (access.isGuest) {
          toast.error(tBusiness("toast.cartSignInRequired"), {
            action: {
              label: tBusiness("toast.followSignInCta"),
              onClick: () => router.push("/sign-in"),
            },
          });
        } else {
          toast.error(tBusiness("toast.cartNotAllowed"));
        }
        return;
      }
      if (clientCart.isInCart(entry)) {
        clientCart.removeFromCart(entry);
        toast.success(tBusiness("catalogue.removedFromCart"));
        return;
      }
      clientCart.addToCart(entry);
      toast.success(tBusiness("catalogue.addedToCart"));
    },
    [access.canAddToCart, access.isGuest, clientCart, router, tBusiness],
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
    },
    [access.canAddToRequest, access.isGuest, clientRequests, router, tBusiness],
  );

  const handleToggleRequestForHit = useCallback(
    (hit: CatalogSearchItemHit) => {
      handleAddToRequest(catalogSearchHitToCatalogueItem(hit));
    },
    [handleAddToRequest],
  );

  const handleToggleCartForHit = useCallback(
    (hit: CatalogSearchItemHit) => {
      handleAddToCart(catalogSearchHitToCatalogueItem(hit));
    },
    [handleAddToCart],
  );

  const isHitInRequest = useCallback(
    (hit: CatalogSearchItemHit) =>
      clientRequests.isInRequest(catalogSearchHitToCatalogueItem(hit)),
    [clientRequests],
  );

  const isHitInCart = useCallback(
    (hit: CatalogSearchItemHit) =>
      clientCart.isInCart(catalogSearchHitToCatalogueItem(hit)),
    [clientCart],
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
        added ? tBusiness("toast.followAdded") : tBusiness("toast.followRemoved"),
      );
    },
    [
      access.canFollowBusiness,
      access.isGuest,
      router,
      tBusiness,
      toggleFollow,
    ],
  );

  const [input, setInput] = useState("");
  const [debounced, setDebounced] = useState("");
  const [kind, setKind] = useState<CatalogBrowseKind>("businesses");
  const [category, setCategory] = useState<string[]>([]);
  const [location, setLocation] = useState<string[]>([]);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [catalogDetail, setCatalogDetail] = useState<CatalogItemDetailTarget | null>(
    null,
  );
  const [catalogDetailOpen, setCatalogDetailOpen] = useState(false);

  const formatCategory = useCallback(
    (category: string) => category,
    [],
  );

  const handleOpenItemDetail = useCallback((hit: CatalogSearchItemHit) => {
    setCatalogDetail({
      entry: catalogSearchHitToCatalogueItem(hit),
      businessId: hit.business.id,
      slug: hit.business.slug,
      businessName: hit.business.name,
    });
    setCatalogDetailOpen(true);
  }, []);

  const handleCatalogDetailOpenChange = useCallback((open: boolean) => {
    setCatalogDetailOpen(open);
    if (!open) setCatalogDetail(null);
  }, []);

  const { data: facets, isLoading: facetsLoading } = useCatalogFacets();

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(input), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(id);
  }, [input]);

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

  const browseKindLabels: Record<CatalogBrowseKind, string> = {
    businesses: t("filters.typePages"),
    services: t("filters.typeServices"),
    products: t("filters.typeProducts"),
  };

  /** Skeleton grid only while preloading — no toolbar “Loading” spinner. */
  const toolbarLoading = false;

  return (
    <div className="mx-auto w-full max-w-none">
      <div className="relative -mx-3 mb-2 w-[calc(100%+1.5rem)] md:-mx-5 md:w-[calc(100%+2.5rem)]">
        <div className="relative overflow-hidden border-b border-border/60 bg-card">
          <div
            className="app-soft-gradient pointer-events-none absolute inset-0"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-price/10 blur-3xl"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-12 size-48 rounded-full bg-primary/5 blur-3xl"
            aria-hidden
          />

          <div className="relative py-6 text-center md:py-8">
            <h1 className="font-heading text-2xl font-bold leading-tight tracking-tight text-brand-text sm:text-3xl md:text-4xl">
              {t("titleBefore")}{" "}
              <span className="catalog-price">{t("titleHighlight")}</span>
              {t("titleAfter") ? (
                <span className="text-brand-text"> {t("titleAfter")}</span>
              ) : null}
            </h1>

            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-brand-muted md:mt-4 md:text-lg">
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
          reverseGeocodeFailedMessage={t("filters.locationReverseGeocodeFailed")}
          filtersToggleLabel={t("filters.toggle")}
          clearAllLabel={t("filters.clearAll")}
          clearShortLabel={t("filters.clearShort")}
          onClearAll={resetCatalogSearch}
          kind={kind}
          onKindChange={setKind}
          browseKindLabels={browseKindLabels}
          browseKindAriaLabel={t("filters.typeLabel")}
        />
      </div>

      <div
        className={cn(
          "space-y-7 pt-4 transition-[padding] duration-300 ease-out",
          showScrollTop && "pb-20 sm:pb-24",
        )}
      >
            {showLoading ? <CatalogResultGridSkeleton kind={kind} /> : null}

            {canSearch && isError ? (
              <p className="py-8 text-center text-sm text-destructive" role="alert">
                {t("error")}
              </p>
            ) : null}

            {showEmpty ? (
              <p className="py-8 text-center text-sm text-muted-foreground">{t("empty")}</p>
            ) : null}

            {canSearch && data != null && resultCount > 0 ? (
              <CatalogResultSections
                data={data}
                kind={kind}
                isFollowing={displayIsFollowing}
                onToggleBusinessFollow={handleToggleBusinessFollow}
                onOpenItemDetail={handleOpenItemDetail}
                onToggleRequest={
                  access.canAddToRequest ? handleToggleRequestForHit : undefined
                }
                isInRequest={
                  access.canAddToRequest ? isHitInRequest : undefined
                }
                onToggleCart={
                  access.canAddToCart || access.isGuest
                    ? handleToggleCartForHit
                    : undefined
                }
                isInCart={
                  access.canAddToCart ? isHitInCart : undefined
                }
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
              <p className="py-8 text-center text-sm text-muted-foreground">
                {t(browseEmptyKey(kind))}
              </p>
            ) : null}

            {showBrowse && browseData != null ? (
              <CatalogResultSections
                data={browseData}
                kind={kind}
                isFollowing={displayIsFollowing}
                onToggleBusinessFollow={handleToggleBusinessFollow}
                onOpenItemDetail={handleOpenItemDetail}
                onToggleRequest={
                  access.canAddToRequest ? handleToggleRequestForHit : undefined
                }
                isInRequest={
                  access.canAddToRequest ? isHitInRequest : undefined
                }
                onToggleCart={
                  access.canAddToCart || access.isGuest
                    ? handleToggleCartForHit
                    : undefined
                }
                isInCart={
                  access.canAddToCart ? isHitInCart : undefined
                }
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
        onAddToCart={
          access.canAddToCart && catalogDetail ? handleAddToCart : undefined
        }
        onAddToRequest={
          access.canAddToRequest && catalogDetail
            ? handleAddToRequest
            : undefined
        }
        isInCart={
          catalogDetail?.entry
            ? clientCart.isInCart(catalogDetail.entry)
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
  onToggleCart,
  isInCart,
}: {
  item: CatalogGridItem;
  isFollowing: (slug: string) => boolean;
  onToggleBusinessFollow: (slug: string) => void;
  onOpenItemDetail: (hit: CatalogSearchItemHit) => void;
  onToggleRequest?: (hit: CatalogSearchItemHit) => void;
  isInRequest?: (hit: CatalogSearchItemHit) => boolean;
  onToggleCart?: (hit: CatalogSearchItemHit) => void;
  isInCart?: (hit: CatalogSearchItemHit) => boolean;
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
      cartAction={
        onToggleCart && isInCart
          ? {
              isInCart: isInCart(item.hit),
              onToggle: () => onToggleCart(item.hit),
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
  onToggleCart,
  isInCart,
}: {
  items: CatalogGridItem[];
  gridClass: string;
  isFollowing: (slug: string) => boolean;
  onToggleBusinessFollow: (slug: string) => void;
  onOpenItemDetail: (hit: CatalogSearchItemHit) => void;
  onToggleRequest?: (hit: CatalogSearchItemHit) => void;
  isInRequest?: (hit: CatalogSearchItemHit) => boolean;
  onToggleCart?: (hit: CatalogSearchItemHit) => void;
  isInCart?: (hit: CatalogSearchItemHit) => boolean;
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
            onToggleCart={onToggleCart}
            isInCart={isInCart}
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
  isFollowing,
  onToggleBusinessFollow,
  onOpenItemDetail,
  onToggleRequest,
  isInRequest,
  onToggleCart,
  isInCart,
  hasMore = false,
  isLoadingMore = false,
  onLoadMore,
  loadingMoreLabel,
}: {
  data: CatalogSearchResponse;
  kind: CatalogSearchKind;
  isFollowing: (slug: string) => boolean;
  onToggleBusinessFollow: (slug: string) => void;
  onOpenItemDetail: (hit: CatalogSearchItemHit) => void;
  onToggleRequest?: (hit: CatalogSearchItemHit) => void;
  isInRequest?: (hit: CatalogSearchItemHit) => boolean;
  onToggleCart?: (hit: CatalogSearchItemHit) => void;
  isInCart?: (hit: CatalogSearchItemHit) => boolean;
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
      <section className="space-y-4" aria-label={t(browseHeadingKey(kind))}>
        <CatalogResultGrid
          items={items}
          gridClass={catalogSearchGridClassForItems(items, kind)}
          isFollowing={isFollowing}
          onToggleBusinessFollow={onToggleBusinessFollow}
          onOpenItemDetail={onOpenItemDetail}
          onToggleRequest={onToggleRequest}
          isInRequest={isInRequest}
          onToggleCart={onToggleCart}
          isInCart={isInCart}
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
            isFollowing={isFollowing}
            onToggleBusinessFollow={onToggleBusinessFollow}
            onOpenItemDetail={onOpenItemDetail}
            onToggleRequest={onToggleRequest}
            isInRequest={isInRequest}
            onToggleCart={onToggleCart}
            isInCart={isInCart}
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
  const tabRefs = useRef<Partial<Record<CatalogBrowseKind, HTMLButtonElement>>>(
    {},
  );

  const focusKind = (kind: CatalogBrowseKind) => {
    tabRefs.current[kind]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = CATALOG_BROWSE_KINDS.indexOf(value);
    if (index < 0) return;

    let nextIndex: number | null = null;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        nextIndex = (index + 1) % CATALOG_BROWSE_KINDS.length;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        nextIndex =
          (index - 1 + CATALOG_BROWSE_KINDS.length) % CATALOG_BROWSE_KINDS.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = CATALOG_BROWSE_KINDS.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const nextKind = CATALOG_BROWSE_KINDS[nextIndex];
    onChange(nextKind);
    focusKind(nextKind);
  };

  return (
    <div
      className={cn("min-w-0 shrink-0", className)}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
    >
      <div className="business-segmented-control w-full min-w-0 max-w-full sm:w-fit">
        {CATALOG_BROWSE_KINDS.map((kind) => (
          <button
            key={kind}
            ref={(node) => {
              if (node) tabRefs.current[kind] = node;
              else delete tabRefs.current[kind];
            }}
            type="button"
            role="tab"
            aria-selected={value === kind}
            tabIndex={value === kind ? 0 : -1}
            onClick={() => onChange(kind)}
            className={cn(
              "business-segment-item business-segment-item-compact min-w-0 flex-1 sm:flex-none",
              value === kind
                ? "business-segment-item-active"
                : "business-segment-item-inactive",
            )}
          >
            {labels[kind]}
          </button>
        ))}
      </div>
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
  filtersToggleLabel: string;
  clearAllLabel: string;
  clearShortLabel: string;
  onClearAll: () => void;
}) {
  const t = useTranslations("home");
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
  };

  const hasActiveSearchOrFilters =
    trimmedInput !== "" ||
    kind !== "businesses" ||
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
            <span className="hidden sm:inline">{loadingLabel}</span>
          </span>
        ) : null}

        {hasActiveSearchOrFilters ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 shrink-0 gap-1.5 rounded-full border-border bg-background px-2.5 shadow-xs sm:px-3"
            onClick={onClearAll}
            aria-label={clearAllLabel}
          >
            <X className="size-4 shrink-0" aria-hidden />
            <span className="hidden sm:inline">{clearShortLabel}</span>
          </Button>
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
      </div>

      {hasActiveFilters ? (
        <p className="text-xs text-muted-foreground lg:hidden">
          {t("filters.activeCount", { count: activeFilterCount })}
        </p>
      ) : null}
    </div>
  );
}
