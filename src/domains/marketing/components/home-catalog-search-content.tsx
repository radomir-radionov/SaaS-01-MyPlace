"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  BUSINESS_CATEGORY_OTHER,
  orderBusinessCategoriesForSelect,
} from "@/domains/business/business-categories";
import { getBusinessCategoryIcon } from "@/domains/business/business-category-icons";
import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import {
  SearchableSelect,
  searchableSelectFooterActionClass,
} from "@/shared/components/ui/searchable-select";
import {
  CATALOG_LOCATION_ALL,
  CatalogLocationFilter,
} from "@/domains/business/components/catalog-location-filter";
import { CatalogResultGridSkeleton } from "@/domains/business/components/catalog-search-card-skeleton";
import { CatalogSearchBusinessCard } from "@/domains/business/components/catalog-search-business-card";
import { CatalogSearchItemCard } from "@/domains/business/components/catalog-search-item-card";
import {
  useCatalogFacets,
  useCatalogPages,
  useCatalogSearch,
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
import { ArrowUp, Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { toast } from "sonner";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { catalogSearchHitToCatalogueItem } from "@/domains/business/catalog-search-hit";
import { BusinessCatalogueItemDetailDialog } from "@/domains/business/components/business-catalogue-item-detail-dialog";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { useBusinessFollows } from "@/domains/business/hooks/use-business-follows";
import { useClientCart } from "@/domains/business/hooks/use-client-cart";
import { useRouter } from "@/shared/i18n/navigation";

const SEARCH_DEBOUNCE_MS = 350;
const SCROLL_TO_TOP_THRESHOLD_PX = 520;
const CATEGORY_ALL = "__all__";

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
}>;

type CatalogSearchItemHit =
  | CatalogSearchResponse["services"][number]
  | CatalogSearchResponse["products"][number];

type CatalogGridLayout = "business" | "item";

function catalogGridLayoutForItems(
  items: CatalogGridItem[],
  kind: CatalogSearchKind,
): CatalogGridLayout {
  if (kind === "services" || kind === "products") return "item";
  if (kind === "businesses") return "business";
  return items.length > 0 && items.every((item) => item.type !== "business")
    ? "item"
    : "business";
}

const CATALOG_GRID_CLASS: Record<CatalogGridLayout, string> = {
  business: "scroll-mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
  item: "scroll-mt-20 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
};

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
  const [category, setCategory] = useState(CATEGORY_ALL);
  const [location, setLocation] = useState(CATALOG_LOCATION_ALL);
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
    setCategory(CATEGORY_ALL);
    setLocation(CATALOG_LOCATION_ALL);
  }, []);

  const scrollToTop = useCallback(() => {
    document.scrollingElement?.scrollTo({ top: 0, behavior: "smooth" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const trimmedDebounced = debounced.trim();
  const canSearch = trimmedDebounced.length >= CATALOG_SEARCH_QUERY_MIN;
  const categoryFilter =
    category === CATEGORY_ALL ? undefined : category;
  const locationFilter =
    location === CATALOG_LOCATION_ALL ? undefined : location;

  const { data, isPending, isError, isFetching } = useCatalogSearch({
    query: debounced,
    kind,
    category: categoryFilter,
    location: locationFilter,
  });

  const {
    data: browseData,
    isPending: browsePending,
    isError: browseError,
    isFetching: browseFetching,
  } = useCatalogPages({
    kind,
    category: categoryFilter,
    location: locationFilter,
    enabled: !canSearch,
  });

  const showLoading = canSearch && (isPending || isFetching);

  const resultCount = data ? catalogResultCount(data) : 0;
  const browseCount = browseData ? catalogResultCount(browseData) : 0;

  const showEmpty =
    canSearch && !showLoading && !isError && data != null && resultCount === 0;

  const showBrowse =
    !canSearch &&
    !browsePending &&
    !browseError &&
    browseData != null &&
    browseCount > 0;

  const showBrowseLoading = !canSearch && (browsePending || browseFetching);
  const showBrowseEmpty =
    !canSearch &&
    !showBrowseLoading &&
    !browseError &&
    browseData != null &&
    browseCount === 0;

  const browseKindLabels: Record<CatalogBrowseKind, string> = {
    businesses: t("filters.typePages"),
    services: t("filters.typeServices"),
    products: t("filters.typeProducts"),
  };

  const toolbarLoading = showLoading || showBrowseLoading;

  return (
    <div className="mx-auto w-full max-w-none">
      <div className="relative">
        <div
          className="app-soft-gradient pointer-events-none absolute -left-3 -right-3 top-0 z-0 h-full md:-left-5 md:-right-5"
          aria-hidden
        />

        <div className="relative z-10 px-3 pt-8 text-center md:px-5 md:pt-10">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-brand-text sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-3 pb-7 text-lg text-brand-muted">{t("subtitle")}</p>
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
              canSearch={canSearch}
              debouncedQuery={trimmedDebounced}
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
                isInCart={clientCart.isInCart}
                onAddToCart={handleAddToCart}
                onOpenItemDetail={handleOpenItemDetail}
              />
            ) : null}

            {showBrowseLoading ? <CatalogResultGridSkeleton kind={kind} /> : null}

            {!canSearch && browseError ? (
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
                isInCart={clientCart.isInCart}
                onAddToCart={handleAddToCart}
                onOpenItemDetail={handleOpenItemDetail}
              />
            ) : null}
      </div>

      <BusinessCatalogueItemDetailDialog
        businessId={catalogDetail?.businessId ?? 0}
        slug={catalogDetail?.slug ?? ""}
        entry={catalogDetail?.entry ?? null}
        open={catalogDetailOpen}
        onOpenChange={handleCatalogDetailOpenChange}
        formatCategory={formatCategory}
        onAddToCart={
          access.canAddToCart && catalogDetail
            ? handleAddToCart
            : undefined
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
  isInCart,
  onAddToCart,
  onOpenItemDetail,
}: {
  item: CatalogGridItem;
  isFollowing: (slug: string) => boolean;
  onToggleBusinessFollow: (slug: string) => void;
  isInCart: (entry: CatalogueItem) => boolean;
  onAddToCart: (entry: CatalogueItem) => void;
  onOpenItemDetail: (hit: CatalogSearchItemHit) => void;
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

  const entry = catalogSearchHitToCatalogueItem(item.hit);
  return (
    <CatalogSearchItemCard
      hit={item.hit}
      onSelect={() => onOpenItemDetail(item.hit)}
      isInCart={isInCart(entry)}
      onAddToCart={() => onAddToCart(entry)}
    />
  );
}

function CatalogResultGrid({
  items,
  layout,
  isFollowing,
  onToggleBusinessFollow,
  isInCart,
  onAddToCart,
  onOpenItemDetail,
}: {
  items: CatalogGridItem[];
  layout: CatalogGridLayout;
  isFollowing: (slug: string) => boolean;
  onToggleBusinessFollow: (slug: string) => void;
  isInCart: (entry: CatalogueItem) => boolean;
  onAddToCart: (entry: CatalogueItem) => void;
  onOpenItemDetail: (hit: CatalogSearchItemHit) => void;
}) {
  return (
    <ul className={CATALOG_GRID_CLASS[layout]}>
      {items.map((item) => (
        <li key={item.key} className="flex h-full min-h-0">
          <CatalogGridCard
            item={item}
            isFollowing={isFollowing}
            onToggleBusinessFollow={onToggleBusinessFollow}
            isInCart={isInCart}
            onAddToCart={onAddToCart}
            onOpenItemDetail={onOpenItemDetail}
          />
        </li>
      ))}
    </ul>
  );
}

function CatalogResultSections({
  data,
  kind,
  isFollowing,
  onToggleBusinessFollow,
  isInCart,
  onAddToCart,
  onOpenItemDetail,
}: {
  data: CatalogSearchResponse;
  kind: CatalogSearchKind;
  isFollowing: (slug: string) => boolean;
  onToggleBusinessFollow: (slug: string) => void;
  isInCart: (entry: CatalogueItem) => boolean;
  onAddToCart: (entry: CatalogueItem) => void;
  onOpenItemDetail: (hit: CatalogSearchItemHit) => void;
}) {
  const t = useTranslations("home");

  if (kind !== "all") {
    const items = buildCatalogGridItems(data);
    return (
      <section className="space-y-4" aria-label={t(browseHeadingKey(kind))}>
        <CatalogResultGrid
          items={items}
          layout={catalogGridLayoutForItems(items, kind)}
          isFollowing={isFollowing}
          onToggleBusinessFollow={onToggleBusinessFollow}
          isInCart={isInCart}
          onAddToCart={onAddToCart}
          onOpenItemDetail={onOpenItemDetail}
        />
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
            layout={catalogGridLayoutForItems(section.items, kind)}
            isFollowing={isFollowing}
            onToggleBusinessFollow={onToggleBusinessFollow}
            isInCart={isInCart}
            onAddToCart={onAddToCart}
            onOpenItemDetail={onOpenItemDetail}
          />
        </section>
      ))}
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

const LG_MIN_WIDTH_PX = 1024;

function useIsLargeScreen() {
  const [isLarge, setIsLarge] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${LG_MIN_WIDTH_PX}px)`);
    const update = () => setIsLarge(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return isLarge;
}

function CatalogFilterChip({
  label,
  onRemove,
  removeLabel,
}: {
  label: string;
  onRemove: () => void;
  removeLabel: string;
}) {
  return (
    <button
      type="button"
      onClick={onRemove}
      className="inline-flex max-w-full items-center gap-1 rounded-full border border-border bg-muted/50 py-0.5 pl-2.5 pr-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
      aria-label={removeLabel}
    >
      <span className="truncate">{label}</span>
      <X className="size-3 shrink-0 text-muted-foreground" aria-hidden />
    </button>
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
  canSearch,
  debouncedQuery,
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
  canSearch: boolean;
  debouncedQuery: string;
  category: string;
  location: string;
  facetsLoading: boolean;
  categories: string[];
  locations: string[];
  popularLocations: string[];
  onCategoryChange: (value: string) => void;
  onLocationChange: (value: string) => void;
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
  const categoryInputIdMobile = useId();
  const categoryInputIdDesktop = useId();
  const [openFilter, setOpenFilter] = useState<"category" | "location" | null>(
    null,
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const isLargeScreen = useIsLargeScreen();

  useEffect(() => {
    if (!isLargeScreen && !mobileFiltersOpen && openFilter !== null) {
      setOpenFilter(null);
    }
  }, [isLargeScreen, mobileFiltersOpen, openFilter]);

  const categoryOptions = useMemo(
    () =>
      orderBusinessCategoriesForSelect(
        categories.filter((entry) => entry !== BUSINESS_CATEGORY_OTHER),
      ),
    [categories],
  );

  const categoryPinnedOptions = useMemo(
    () =>
      categories.includes(BUSINESS_CATEGORY_OTHER)
        ? [{ value: BUSINESS_CATEGORY_OTHER, label: categoryOtherLabel }]
        : [],
    [categories, categoryOtherLabel],
  );

  const trimmedInput = input.trim();

  const hasActiveSearchOrFilters =
    trimmedInput !== "" ||
    kind !== "businesses" ||
    category !== CATEGORY_ALL ||
    location !== CATALOG_LOCATION_ALL;

  const activeFilterCount =
    (category !== CATEGORY_ALL ? 1 : 0) +
    (location !== CATALOG_LOCATION_ALL ? 1 : 0) +
    (kind !== "businesses" ? 1 : 0);

  const categoryChipLabel =
    category === CATEGORY_ALL
      ? null
      : category === BUSINESS_CATEGORY_OTHER
        ? categoryOtherLabel
        : category;

  const locationChipLabel =
    location === CATALOG_LOCATION_ALL ? null : location;

  const kindChipLabel =
    kind === "businesses" ? null : browseKindLabels[kind];

  const hasActiveFilters = activeFilterCount > 0;

  const statusMessage = canSearch
    ? t("status.searching", { query: debouncedQuery })
    : t("status.browsing", { type: browseKindLabels[kind] });

  const renderCategoryLocationFilters = (
    categoryInputId: string,
    layout: "mobile" | "desktop",
  ) => {
    const isActiveLayout = isLargeScreen
      ? layout === "desktop"
      : layout === "mobile" && mobileFiltersOpen;

    const categoryWidthClass =
      layout === "desktop"
        ? "shrink-0"
        : "min-w-0 w-full sm:w-auto sm:min-w-[9.5rem] sm:max-w-xs";

    const locationWidthClass =
      layout === "desktop"
        ? "shrink-0"
        : "min-w-0 w-full sm:w-auto sm:min-w-[8.75rem] sm:max-w-[9.75rem]";

    return (
      <>
        <div className={categoryWidthClass}>
          <SearchableSelect
            id={categoryInputId}
            value={category}
            open={openFilter === "category" && isActiveLayout}
            onOpenChange={(next) => setOpenFilter(next ? "category" : null)}
            onValueChange={onCategoryChange}
            options={categoryOptions}
            pinnedOptions={categoryPinnedOptions}
            disabled={facetsLoading}
            aria-label={categoryLabel}
            placeholder={categoryAllLabel}
            allValue={CATEGORY_ALL}
            allLabel={categoryAllLabel}
            emptyMessage={categoryEmptyLabel}
            getOptionIcon={(value) =>
              getBusinessCategoryIcon(value, { allValue: CATEGORY_ALL })
            }
            triggerFitContent
            listMinWidth={280}
            className="bg-background"
            listFooter={
              <button
                type="button"
                className={searchableSelectFooterActionClass}
                onClick={() => {
                  const categoryField = document.getElementById(
                    categoryInputId,
                  ) as HTMLInputElement | null;
                  categoryField?.focus();
                }}
              >
                {categoryNotListedLabel}
              </button>
            }
          />
        </div>

        <div className={locationWidthClass}>
          <CatalogLocationFilter
            value={location}
            open={openFilter === "location" && isActiveLayout}
            onOpenChange={(next) => setOpenFilter(next ? "location" : null)}
            onValueChange={onLocationChange}
            locations={locations}
            popularLocations={popularLocations}
            disabled={facetsLoading}
            aria-label={locationLabel}
            allLabel={locationAllLabel}
            useCurrentLocationLabel={useCurrentLocationLabel}
            geolocationDeniedMessage={geolocationDeniedMessage}
            geolocationFailedMessage={geolocationFailedMessage}
            reverseGeocodeFailedMessage={reverseGeocodeFailedMessage}
          />
        </div>
      </>
    );
  };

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
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 shrink-0 gap-1.5 border-border bg-background shadow-xs"
          aria-expanded={mobileFiltersOpen}
          aria-controls="catalog-mobile-filters"
          aria-label={filtersToggleLabel}
          onClick={() => setMobileFiltersOpen((open) => !open)}
        >
          <SlidersHorizontal className="size-4 shrink-0" aria-hidden />
          {filtersToggleLabel}
          {activeFilterCount > 0 ? (
            <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold leading-none text-primary-foreground">
              {activeFilterCount}
            </span>
          ) : null}
        </Button>
        <CatalogBrowseKindToggle
          value={kind}
          onChange={onKindChange}
          labels={browseKindLabels}
          ariaLabel={browseKindAriaLabel}
          className="min-w-0 flex-1"
        />
      </div>

      {hasActiveFilters ? (
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 lg:hidden">
          {categoryChipLabel ? (
            <CatalogFilterChip
              label={categoryChipLabel}
              onRemove={() => onCategoryChange(CATEGORY_ALL)}
              removeLabel={t("filters.removeChip", { filter: categoryChipLabel })}
            />
          ) : null}
          {locationChipLabel ? (
            <CatalogFilterChip
              label={locationChipLabel}
              onRemove={() => onLocationChange(CATALOG_LOCATION_ALL)}
              removeLabel={t("filters.removeChip", { filter: locationChipLabel })}
            />
          ) : null}
          {kindChipLabel ? (
            <CatalogFilterChip
              label={kindChipLabel}
              onRemove={() => onKindChange("businesses")}
              removeLabel={t("filters.removeChip", { filter: kindChipLabel })}
            />
          ) : null}
        </div>
      ) : null}

      <div
        id="catalog-mobile-filters"
        className={cn(
          "flex min-w-0 flex-col gap-2 lg:hidden",
          !mobileFiltersOpen && "hidden",
        )}
      >
        {renderCategoryLocationFilters(categoryInputIdMobile, "mobile")}
        {hasActiveFilters ? (
          <p className="text-xs text-muted-foreground">
            {t("filters.activeCount", { count: activeFilterCount })}
          </p>
        ) : null}
      </div>

      <div className="hidden min-w-0 items-center gap-2 lg:flex">
        <div className="flex shrink-0 items-center gap-1.5">
          {renderCategoryLocationFilters(categoryInputIdDesktop, "desktop")}
        </div>
        <CatalogBrowseKindToggle
          value={kind}
          onChange={onKindChange}
          labels={browseKindLabels}
          ariaLabel={browseKindAriaLabel}
        />
      </div>

      <p
        className="border-t border-border/60 pt-2 text-xs text-muted-foreground lg:hidden"
        aria-live="polite"
      >
        {statusMessage}
      </p>
    </div>
  );
}
