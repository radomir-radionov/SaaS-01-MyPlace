"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import {
  BUSINESS_CATEGORY_OTHER,
  orderBusinessCategoriesForSelect,
} from "@/domains/business/business-categories";
import { getBusinessCategoryIcon } from "@/domains/business/business-category-icons";
import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { SearchableSelect } from "@/shared/components/ui/searchable-select";
import {
  CATALOG_LOCATION_ALL,
  CatalogLocationFilter,
} from "@/domains/business/components/catalog-location-filter";
import { CATALOG_RESULT_PAGE_SIZE } from "@/domains/business/components/business-catalogue-utils";
import { CatalogResultCarousel } from "@/domains/business/components/catalog-result-carousel";
import { CatalogSearchBusinessCard } from "@/domains/business/components/catalog-search-business-card";
import { CatalogSearchItemCard } from "@/domains/business/components/catalog-search-item-card";
import {
  useCatalogFacets,
  useCatalogPages,
  useCatalogSearch,
} from "@/domains/business/queries";
import {
  CATALOG_SEARCH_QUERY_MIN,
  catalogSearchKindValues,
  type CatalogSearchKind,
  type CatalogSearchProductHit,
  type CatalogSearchResponse,
  type CatalogSearchServiceHit,
} from "@/domains/business/schemas/catalog-search";
import { Loader2, Search, X } from "lucide-react";
import { toast } from "sonner";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { catalogSearchHitToCatalogueItem } from "@/domains/business/catalog-search-hit";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { useBusinessFollows } from "@/domains/business/hooks/use-business-follows";
import { useClientCart } from "@/domains/business/hooks/use-client-cart";
import { useRouter } from "@/shared/i18n/navigation";

const SEARCH_DEBOUNCE_MS = 350;
const CATEGORY_ALL = "__all__";

type CatalogGridItem =
  | { type: "business"; key: string; business: CatalogSearchResponse["businesses"][number] }
  | { type: "service"; key: string; hit: CatalogSearchResponse["services"][number] }
  | { type: "product"; key: string; hit: CatalogSearchResponse["products"][number] };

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
  const [kind, setKind] = useState<CatalogSearchKind>("all");
  const [category, setCategory] = useState(CATEGORY_ALL);
  const [location, setLocation] = useState(CATALOG_LOCATION_ALL);

  const { data: facets, isLoading: facetsLoading } = useCatalogFacets();

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(input), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(id);
  }, [input]);

  const resetCatalogSearch = useCallback(() => {
    setInput("");
    setDebounced("");
    setKind("all");
    setCategory(CATEGORY_ALL);
    setLocation(CATALOG_LOCATION_ALL);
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

  const kindLabels: Record<CatalogSearchKind, string> = {
    all: t("filters.typeAll"),
    businesses: t("filters.typeBusinesses"),
    services: t("filters.typeServices"),
    products: t("filters.typeProducts"),
  };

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
              kind={kind}
              category={category}
              location={location}
              facetsLoading={facetsLoading}
              categories={facets?.categories ?? []}
              locations={facets?.locations ?? []}
              popularLocations={facets?.popularLocations ?? []}
              kindLabels={kindLabels}
              onKindChange={setKind}
              onCategoryChange={setCategory}
              onLocationChange={setLocation}
              typeLabel={t("filters.typeLabel")}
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
              clearAllLabel={t("filters.clearAll")}
              onClearAll={resetCatalogSearch}
            />
      </div>

      <div className="space-y-7 pt-7">
            {showLoading ? (
              <p className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
                <Loader2 className="size-5 animate-spin" aria-hidden />
                {t("loading")}
              </p>
            ) : null}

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
              />
            ) : null}

            {showBrowseLoading ? (
              <p className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
                <Loader2 className="size-5 animate-spin" aria-hidden />
                {t("browseLoading")}
              </p>
            ) : null}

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
              />
            ) : null}
      </div>
    </div>
  );
}

function CatalogGridCard({
  item,
  isFollowing,
  onToggleBusinessFollow,
  isInCart,
  onAddToCart,
}: {
  item: CatalogGridItem;
  isFollowing: (slug: string) => boolean;
  onToggleBusinessFollow: (slug: string) => void;
  isInCart: (entry: CatalogueItem) => boolean;
  onAddToCart: (entry: CatalogueItem) => void;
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
}: {
  items: CatalogGridItem[];
  layout: CatalogGridLayout;
  isFollowing: (slug: string) => boolean;
  onToggleBusinessFollow: (slug: string) => void;
  isInCart: (entry: CatalogueItem) => boolean;
  onAddToCart: (entry: CatalogueItem) => void;
}) {
  if (items.length > CATALOG_RESULT_PAGE_SIZE) {
    return (
      <CatalogResultCarousel
        items={items}
        layout={layout}
        renderItem={(item) => (
          <CatalogGridCard
            item={item}
            isFollowing={isFollowing}
            onToggleBusinessFollow={onToggleBusinessFollow}
            isInCart={isInCart}
            onAddToCart={onAddToCart}
          />
        )}
      />
    );
  }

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
}: {
  data: CatalogSearchResponse;
  kind: CatalogSearchKind;
  isFollowing: (slug: string) => boolean;
  onToggleBusinessFollow: (slug: string) => void;
  isInCart: (entry: CatalogueItem) => boolean;
  onAddToCart: (entry: CatalogueItem) => void;
}) {
  const t = useTranslations("home");

  if (kind !== "all") {
    const items = buildCatalogGridItems(data);
    const headingId = `catalog-section-${kind}`;
    return (
      <section aria-labelledby={headingId} className="space-y-4">
        <h2
          id={headingId}
          className="text-lg font-semibold tracking-tight text-foreground"
        >
          {t(browseHeadingKey(kind))}
        </h2>
        <CatalogResultGrid
          items={items}
          layout={catalogGridLayoutForItems(items, kind)}
          isFollowing={isFollowing}
          onToggleBusinessFollow={onToggleBusinessFollow}
          isInCart={isInCart}
          onAddToCart={onAddToCart}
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
          />
        </section>
      ))}
    </div>
  );
}

function SearchToolbar({
  input,
  onInputChange,
  searchLabel,
  searchPlaceholder,
  kind,
  category,
  location,
  facetsLoading,
  categories,
  locations,
  popularLocations,
  kindLabels,
  onKindChange,
  onCategoryChange,
  onLocationChange,
  typeLabel,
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
  clearAllLabel,
  onClearAll,
}: {
  input: string;
  onInputChange: (value: string) => void;
  searchLabel: string;
  searchPlaceholder: string;
  kind: CatalogSearchKind;
  category: string;
  location: string;
  facetsLoading: boolean;
  categories: string[];
  locations: string[];
  popularLocations: string[];
  kindLabels: Record<CatalogSearchKind, string>;
  onKindChange: (value: CatalogSearchKind) => void;
  onCategoryChange: (value: string) => void;
  onLocationChange: (value: string) => void;
  typeLabel: string;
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
  clearAllLabel: string;
  onClearAll: () => void;
}) {
  const categoryInputId = useId();
  const [openFilter, setOpenFilter] = useState<
    "kind" | "category" | "location" | null
  >(null);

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

  const hasActiveSearchOrFilters =
    input.trim() !== "" ||
    kind !== "all" ||
    category !== CATEGORY_ALL ||
    location !== CATALOG_LOCATION_ALL;

  return (
    <div className="flex w-full min-w-0 flex-col gap-2.5 rounded-lg border border-border bg-card p-2.5 shadow-xs lg:flex-row lg:items-center lg:gap-3">
      <label className="relative min-w-0 w-full flex-1 lg:min-w-[12rem]">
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
          className="h-9 w-full border-0 bg-transparent pl-9 shadow-none focus-visible:ring-0"
          autoComplete="off"
        />
      </label>

      <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:shrink-0 lg:gap-2">
        <div className="min-w-0 lg:w-[8.75rem] xl:w-[9.75rem]">
          <Select
            value={kind}
            open={openFilter === "kind"}
            onOpenChange={(next) => setOpenFilter(next ? "kind" : null)}
            onValueChange={(value) => onKindChange(value as CatalogSearchKind)}
          >
            <SelectTrigger className="h-9 w-full bg-background" aria-label={typeLabel}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {catalogSearchKindValues.map((value) => (
                <SelectItem key={value} value={value}>
                  {kindLabels[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="min-w-0 lg:w-max lg:max-w-xs">
          <SearchableSelect
            id={categoryInputId}
            value={category}
            open={openFilter === "category"}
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
                className="w-full rounded-sm px-2 py-1.5 text-left text-sm font-medium text-primary hover:underline"
                onClick={() => {
                  const input = document.getElementById(
                    categoryInputId,
                  ) as HTMLInputElement | null;
                  input?.focus();
                }}
              >
                {categoryNotListedLabel}
              </button>
            }
          />
        </div>

        <div className="min-w-0 lg:w-[8.75rem] xl:w-[9.75rem]">
          <CatalogLocationFilter
            value={location}
            open={openFilter === "location"}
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
      </div>

      <Button
        type="button"
        variant="outline"
        size="icon"
        className="h-9 w-9 shrink-0 rounded-full bg-background border-border shadow-xs"
        onClick={onClearAll}
        disabled={!hasActiveSearchOrFilters}
        aria-label={clearAllLabel}
      >
        <X className="size-4" aria-hidden />
      </Button>
    </div>
  );
}
