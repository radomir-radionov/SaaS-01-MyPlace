"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  ClipboardList,
  Package,
  Plus,
  type LucideIcon,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { catalogItemStorageKey } from "@/domains/business/catalog-item-storage-key";
import {
  CATALOG_ITEM_QUERY_PARAM,
  findCatalogueItemView,
  parseCatalogItemQueryParam,
} from "@/domains/business/lib/catalog-item-deep-link";
import { usePathname, useRouter } from "@/shared/i18n/navigation";
import type { CatalogCategories, Product, Service } from "@/domains/business/schemas";
import type { CatalogKind } from "@/domains/business/hooks/use-dashboard-page-catalog-edit";
import {
  buildCatalogueItems,
  filterCatalogueByCategory,
  filterCatalogueByTab,
  listCatalogueCategories,
  listDefinedCatalogCategories,
  sortCatalogueItems,
  UNCATEGORIZED,
  type CatalogueTab,
} from "@/domains/business/components/business-catalogue-utils";
import { BUSINESS_CATALOGUE_GRID_CLASS } from "@/domains/business/components/business-catalogue-grid";
import { BusinessCatalogueGridSkeleton } from "@/domains/business/components/catalog-search-card-skeleton";
import { BusinessCatalogueItemCard } from "@/domains/business/components/business-catalogue-item-card";
import { useCatalogReorder } from "@/domains/business/hooks/use-catalog-reorder";
import { BusinessCatalogueItemDetailDialog } from "@/domains/business/components/business-catalogue-item-detail-dialog";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

const BusinessCatalogueSortableGrid = dynamic(
  () =>
    import("@/domains/business/components/business-catalogue-sortable-grid").then(
      (m) => m.BusinessCatalogueSortableGrid,
    ),
  { ssr: false },
);

export type BusinessCatalogueSectionProps = {
  businessId: number;
  slug: string;
  services: Service[];
  products: Product[];
  formatCategory: (category: string) => string;
  editable?: boolean;
  onAddService?: (category?: string) => void;
  onAddProduct?: (category?: string) => void;
  onEditItem?: (entry: CatalogueItem) => void;
  addServiceLabel?: string;
  addProductLabel?: string;
  editLabel?: string;
  catalogCategories?: CatalogCategories | null;
  onAddCategory?: (tab: CatalogueTab) => void;
  addCategoryLabel?: string;
  preferredCategory?: string | null;
  onPreferredCategoryApplied?: () => void;
  /** Item currently open in the catalog edit dialog (page editor only). */
  activeCatalogEdit?: { kind: CatalogKind; id: number } | null;
  previewOnly?: boolean;
  onAddToCart?: (entry: CatalogueItem) => void;
  onAddToRequest?: (entry: CatalogueItem) => void;
  isInCart?: (entry: CatalogueItem) => boolean;
  isInRequest?: (entry: CatalogueItem) => boolean;
  loadMoreServices?: () => void;
  loadMoreProducts?: () => void;
  hasMoreServices?: boolean;
  hasMoreProducts?: boolean;
  isLoadingServices?: boolean;
  isLoadingProducts?: boolean;
  isLoadingMoreServices?: boolean;
  isLoadingMoreProducts?: boolean;
};

export function BusinessCatalogueSection({
  businessId,
  slug,
  services,
  products,
  formatCategory,
  editable = false,
  onAddService,
  onAddProduct,
  onEditItem,
  addServiceLabel,
  addProductLabel,
  editLabel,
  catalogCategories = null,
  onAddCategory,
  addCategoryLabel,
  preferredCategory = null,
  onPreferredCategoryApplied,
  activeCatalogEdit = null,
  previewOnly = false,
  onAddToCart,
  onAddToRequest,
  isInCart,
  isInRequest,
  loadMoreServices,
  loadMoreProducts,
  hasMoreServices = false,
  hasMoreProducts = false,
  isLoadingServices = false,
  isLoadingProducts = false,
  isLoadingMoreServices = false,
  isLoadingMoreProducts = false,
}: BusinessCatalogueSectionProps) {
  const t = useTranslations("business");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const deepLinkEnabled = !editable && !previewOnly;
  const consumedDeepLinkRef = useRef<string | null>(null);
  const itemsGridRef = useRef<HTMLDivElement>(null);
  const scrollToCatalogueItems = useRef(false);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState<CatalogueTab>("services");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<CatalogueItem | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const stripItemFromUrl = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (!params.has(CATALOG_ITEM_QUERY_PARAM)) return;
    params.delete(CATALOG_ITEM_QUERY_PARAM);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  const syncItemToUrl = useCallback(
    (entry: CatalogueItem) => {
      const key = catalogItemStorageKey(entry);
      const params = new URLSearchParams(searchParams.toString());
      if (params.get(CATALOG_ITEM_QUERY_PARAM) === key) return;
      params.set(CATALOG_ITEM_QUERY_PARAM, key);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const allItems = useMemo(
    () => buildCatalogueItems(services, products),
    [services, products],
  );

  const tabFilteredItems = useMemo(
    () => sortCatalogueItems(filterCatalogueByTab(allItems, activeTab)),
    [allItems, activeTab],
  );

  const definedCategories = useMemo(
    () => listDefinedCatalogCategories(catalogCategories, activeTab),
    [activeTab, catalogCategories],
  );

  const categoryOptions = useMemo(
    () => listCatalogueCategories(tabFilteredItems, definedCategories),
    [definedCategories, tabFilteredItems],
  );

  const effectiveCategory = useMemo(() => {
    if (categoryOptions.length === 0) return null;
    if (preferredCategory && categoryOptions.includes(preferredCategory)) {
      return preferredCategory;
    }
    if (activeCategory && categoryOptions.includes(activeCategory)) {
      return activeCategory;
    }
    return categoryOptions[0];
  }, [activeCategory, categoryOptions, preferredCategory]);

  const visibleItems = useMemo(() => {
    if (effectiveCategory === null) return [];
    return filterCatalogueByCategory(tabFilteredItems, effectiveCategory);
  }, [effectiveCategory, tabFilteredItems]);

  const infiniteEnabled = !editable;
  const canLoadMore =
    activeTab === "services" ? hasMoreServices : activeTab === "shop" ? hasMoreProducts : false;
  const isLoadingInitial =
    activeTab === "services"
      ? isLoadingServices
      : activeTab === "shop"
        ? isLoadingProducts
        : false;
  const isLoadingMore =
    activeTab === "services"
      ? isLoadingMoreServices
      : activeTab === "shop"
        ? isLoadingMoreProducts
        : false;

  const requestMore = useCallback(() => {
    if (!infiniteEnabled) return;
    if (activeTab === "services") {
      loadMoreServices?.();
      return;
    }
    loadMoreProducts?.();
  }, [activeTab, infiniteEnabled, loadMoreProducts, loadMoreServices]);

  const { reorder } = useCatalogReorder({
    businessId,
    activeTab,
    effectiveCategory,
    visibleItems,
    previewOnly,
  });

  useEffect(() => {
    if (!preferredCategory) return;
    if (!categoryOptions.includes(preferredCategory)) return;
    onPreferredCategoryApplied?.();
  }, [categoryOptions, onPreferredCategoryApplied, preferredCategory]);

  useEffect(() => {
    if (!searchParams.get(CATALOG_ITEM_QUERY_PARAM)) {
      consumedDeepLinkRef.current = null;
    }
  }, [searchParams]);

  useEffect(() => {
    if (!deepLinkEnabled) return;

    const raw = searchParams.get(CATALOG_ITEM_QUERY_PARAM);
    if (!raw || consumedDeepLinkRef.current === raw) return;

    const ref = parseCatalogItemQueryParam(raw);
    if (!ref || ref.businessId !== businessId) {
      stripItemFromUrl();
      return;
    }

    const view = findCatalogueItemView(services, products, ref);
    if (!view) {
      if (infiniteEnabled) {
        if (ref.kind === "service" && hasMoreServices && !isLoadingMoreServices) {
          loadMoreServices?.();
          return;
        }
        if (ref.kind === "product" && hasMoreProducts && !isLoadingMoreProducts) {
          loadMoreProducts?.();
          return;
        }
      }
      if (ref.kind === "product" && products.length === 0) {
        return;
      }
      if (ref.kind === "service" && services.length === 0) {
        return;
      }
      if (services.length === 0 && products.length === 0) {
        return;
      }
      stripItemFromUrl();
      return;
    }

    consumedDeepLinkRef.current = raw;
    setActiveTab(view.tab);
    setActiveCategory(view.category);
    scrollToCatalogueItems.current = true;
    setSelectedEntry(view.entry);
    setDetailOpen(true);
  }, [
    businessId,
    deepLinkEnabled,
    products,
    searchParams,
    services,
    stripItemFromUrl,
  ]);

  useEffect(() => {
    if (!scrollToCatalogueItems.current) return;
    scrollToCatalogueItems.current = false;
    itemsGridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [activeTab, activeCategory, visibleItems.length]);

  useEffect(() => {
    if (!infiniteEnabled) return;
    if (!canLoadMore) return;
    const el = loadMoreSentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting) return;
        if (isLoadingMore) return;
        requestMore();
      },
      { root: null, rootMargin: "240px", threshold: 0 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [canLoadMore, infiniteEnabled, isLoadingMore, requestMore]);

  const selectTab = (tab: CatalogueTab) => {
    setActiveTab(tab);
    setActiveCategory(null);
  };

  const selectCategory = (category: string) => {
    setActiveCategory(category);
  };

  const handleItemSelect = (entry: CatalogueItem) => {
    setSelectedEntry(entry);
    setDetailOpen(true);
    if (deepLinkEnabled) {
      consumedDeepLinkRef.current = catalogItemStorageKey(entry);
      syncItemToUrl(entry);
    }
  };

  const handleDetailOpenChange = (open: boolean) => {
    setDetailOpen(open);
    if (!open && deepLinkEnabled) {
      stripItemFromUrl();
    }
  };

  const handleEditItem = (entry: CatalogueItem) => {
    onEditItem?.(entry);
  };

  const isEntryEditing = (entry: CatalogueItem) =>
    activeCatalogEdit != null &&
    entry.item.id === activeCatalogEdit.id &&
    entry.kind === activeCatalogEdit.kind;

  const handleAddActive = () => {
    if (editable && definedCategories.length === 0) {
      onAddCategory?.(activeTab);
      return;
    }
    const categoryForCreate =
      definedCategories.find((name) => name === effectiveCategory) ??
      definedCategories[0];
    if (!categoryForCreate) return;
    if (activeTab === "services") {
      onAddService?.(categoryForCreate);
    } else {
      onAddProduct?.(categoryForCreate);
    }
  };

  const addLabel =
    activeTab === "services" ? addServiceLabel : addProductLabel;
  const EmptyCatalogueIcon: LucideIcon =
    activeTab === "services" ? ClipboardList : Package;

  return (
    <>
      <section className="mb-6 border-b border-brand-border pb-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1">
              <h2 className="font-mono text-xs font-black uppercase tracking-[0.12em] text-brand-text">
                {t("catalogue.title")}
              </h2>
              <p className="text-sm text-brand-muted">{t("catalogue.subtitle")}</p>
            </div>
            <div
              className="business-segmented-control shrink-0 self-start"
              role="tablist"
              aria-label={t("catalogue.title")}
            >
              <SegmentButton
                active={activeTab === "services"}
                onClick={() => selectTab("services")}
                label={t("catalogue.tabs.services")}
              />
              <SegmentButton
                active={activeTab === "shop"}
                onClick={() => selectTab("shop")}
                label={t("catalogue.tabs.products")}
              />
            </div>
          </div>

          {editable ? (
            <CatalogueEditActions
              addCategoryLabel={addCategoryLabel}
              addLabel={addLabel}
              onAddCategory={onAddCategory}
              onAddActive={handleAddActive}
              activeTab={activeTab}
            />
          ) : null}
        </div>

        {categoryOptions.length > 0 ? (
          <div
            className="mt-5 flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label={t("catalogue.categoryFilter")}
          >
            <div className="business-filter-scroll min-w-0 flex-1">
              <div className="business-segmented-control">
                {categoryOptions.map((category) => (
                  <SegmentButton
                    key={category}
                    compact
                    active={effectiveCategory === category}
                    label={formatCategory(category)}
                    ariaLabel={t("catalogue.selectCategory", {
                      category: formatCategory(category),
                    })}
                    onClick={() => selectCategory(category)}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </section>

      <div className="space-y-3">
        {visibleItems.length > 0 ? (
          editable ? (
            <BusinessCatalogueSortableGrid
              gridRef={itemsGridRef}
              items={visibleItems}
              onReorder={reorder}
              onSelect={handleItemSelect}
              onEdit={handleEditItem}
              editLabel={editLabel}
              isEntryEditing={isEntryEditing}
              formatCategory={formatCategory}
            />
          ) : (
          <>
            <div ref={itemsGridRef} className={BUSINESS_CATALOGUE_GRID_CLASS}>
              {visibleItems.map((entry) => (
                <BusinessCatalogueItemCard
                  key={`${entry.kind}-${entry.item.id}`}
                  entry={entry}
                  formatCategory={formatCategory}
                  onSelect={handleItemSelect}
                  requestAction={
                    onAddToRequest && isInRequest
                      ? {
                          isInRequest: isInRequest(entry),
                          onToggle: () => onAddToRequest(entry),
                        }
                      : undefined
                  }
                  cartAction={
                    onAddToCart && isInCart
                      ? {
                          isInCart: isInCart(entry),
                          onToggle: () => onAddToCart(entry),
                        }
                      : undefined
                  }
                />
              ))}
            </div>
            {isLoadingMore ? (
              <BusinessCatalogueGridSkeleton count={4} />
            ) : null}
            {infiniteEnabled && canLoadMore ? (
              <div
                ref={loadMoreSentinelRef}
                className="h-8 w-full shrink-0"
                aria-hidden
              />
            ) : null}
          </>
          )
        ) : (
          isLoadingInitial ? (
            <BusinessCatalogueGridSkeleton count={8} />
          ) :
          <div className="business-card border-dashed py-20 text-center">
            <div className="mx-auto flex max-w-sm flex-col items-center gap-3">
              <div className="rounded-lg bg-neutral-100 p-3">
                <EmptyCatalogueIcon
                  className="size-6 text-brand-muted"
                  strokeWidth={1.75}
                  aria-hidden
                />
              </div>
              <p className="italic text-brand-muted">{t("catalogue.empty")}</p>
            </div>
          </div>
        )}
      </div>

      <BusinessCatalogueItemDetailDialog
        businessId={businessId}
        slug={slug}
        entry={selectedEntry}
        open={detailOpen}
        onOpenChange={handleDetailOpenChange}
        formatCategory={formatCategory}
        onEdit={
          editable && onEditItem && selectedEntry
            ? () => onEditItem(selectedEntry)
            : undefined
        }
        editLabel={editable ? editLabel : undefined}
        onAddToCart={editable ? undefined : onAddToCart}
        onAddToRequest={editable ? undefined : onAddToRequest}
        isInCart={selectedEntry && isInCart ? isInCart(selectedEntry) : false}
        isInRequest={
          selectedEntry && isInRequest ? isInRequest(selectedEntry) : false
        }
      />
    </>
  );
}

function CatalogueEditActions({
  addCategoryLabel,
  addLabel,
  onAddCategory,
  onAddActive,
  activeTab,
}: {
  addCategoryLabel?: string;
  addLabel?: string;
  onAddCategory?: (tab: CatalogueTab) => void;
  onAddActive: () => void;
  activeTab: CatalogueTab;
}) {
  const showCategory = Boolean(onAddCategory && addCategoryLabel);
  const showItem = Boolean(addLabel);
  if (!showCategory && !showItem) return null;

  return (
    <div
      className={cn(
        "grid gap-2",
        showCategory && showItem
          ? "max-w-lg grid-cols-1 sm:grid-cols-2"
          : "max-w-xs grid-cols-1",
      )}
    >
      {showCategory ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="business-btn-secondary w-full cursor-pointer"
          onClick={() => onAddCategory!(activeTab)}
        >
          <Plus className="mr-1 size-4" aria-hidden />
          {addCategoryLabel}
        </Button>
      ) : null}
      {showItem ? (
        <Button
          type="button"
          size="sm"
          className="w-full cursor-pointer bg-neutral-900 text-white shadow-none hover:bg-neutral-800 focus-visible:ring-neutral-400"
          onClick={onAddActive}
        >
          <Plus className="mr-1 size-4" aria-hidden />
          {addLabel}
        </Button>
      ) : null}
    </div>
  );
}

function SegmentButton({
  active,
  onClick,
  label,
  compact = false,
  ariaLabel,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  compact?: boolean;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      aria-label={ariaLabel ?? label}
      onClick={onClick}
      className={cn(
        "business-segment-item",
        compact && "business-segment-item-compact",
        active ? "business-segment-item-active" : "business-segment-item-inactive",
      )}
    >
      {label}
    </button>
  );
}
