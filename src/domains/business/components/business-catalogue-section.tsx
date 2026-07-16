"use client";

import { useCallback, useEffect, useMemo, useRef, useState, startTransition } from "react";
import dynamic from "next/dynamic";
import {
  ClipboardList,
  Package,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { replaceBrowserUrl } from "@/shared/lib/replace-browser-url";
import { useSyncedSearchParams } from "@/shared/lib/use-synced-search-params";
import { catalogItemStorageKey } from "@/domains/business/catalog-item-storage-key";
import {
  CATALOG_ITEM_QUERY_PARAM,
  findCatalogueItemView,
  parseCatalogItemQueryParam,
} from "@/domains/business/lib/catalog-item-deep-link";
import type { CatalogCategories, Product, Service } from "@/domains/business/schemas";
import type { CatalogKind } from "@/domains/business/hooks/use-dashboard-page-catalog-edit";
import {
  buildCatalogueItems,
  filterCatalogueByCategory,
  filterCatalogueByTab,
  isCatalogOtherCategory,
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
import { DashboardDeleteCatalogItemDialog } from "@/domains/business/components/dashboard-delete-catalog-item-dialog";
import { CatalogueEditActions } from "@/domains/business/components/catalogue-edit-actions";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { DataLoadError } from "@/shared/components/data-load-error";
import { Button } from "@/shared/components/ui/button";
import { SegmentedControl } from "@/shared/components/segmented-control";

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
  onDeleteItem?: (entry: CatalogueItem) => Promise<boolean>;
  onDeleteAllItemsInCategory?: (
    items: CatalogueItem[],
    category: string,
    categoryLabel: string,
    tab: CatalogueTab,
  ) => Promise<boolean>;
  addServiceLabel?: string;
  addProductLabel?: string;
  editLabel?: string;
  deleteItemLabel?: string;
  deleteAllItemsInCategoryLabel?: string;
  catalogCategories?: CatalogCategories | null;
  onManageCategories?: (tab: CatalogueTab) => void;
  manageCategoriesLabel?: string;
  preferredCategory?: string | null;
  onPreferredCategoryApplied?: () => void;
  /** Item currently open in the catalog edit dialog (page editor only). */
  activeCatalogEdit?: { kind: CatalogKind; id: number } | null;
  previewOnly?: boolean;
  onAddToFavorites?: (entry: CatalogueItem) => void;
  onAddToRequest?: (entry: CatalogueItem) => void;
  isFavorite?: (entry: CatalogueItem) => boolean;
  isInRequest?: (entry: CatalogueItem) => boolean;
  loadMoreServices?: () => void;
  loadMoreProducts?: () => void;
  hasMoreServices?: boolean;
  hasMoreProducts?: boolean;
  isLoadingServices?: boolean;
  isLoadingProducts?: boolean;
  isLoadingMoreServices?: boolean;
  isLoadingMoreProducts?: boolean;
  catalogueLoadError?: boolean;
  onRetryCatalogue?: () => void;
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
  onDeleteItem,
  onDeleteAllItemsInCategory,
  addServiceLabel,
  addProductLabel,
  editLabel,
  deleteItemLabel,
  deleteAllItemsInCategoryLabel,
  catalogCategories = null,
  onManageCategories,
  manageCategoriesLabel,
  preferredCategory = null,
  onPreferredCategoryApplied,
  activeCatalogEdit = null,
  previewOnly = false,
  onAddToFavorites,
  onAddToRequest,
  isFavorite,
  isInRequest,
  loadMoreServices,
  loadMoreProducts,
  hasMoreServices = false,
  hasMoreProducts = false,
  isLoadingServices = false,
  isLoadingProducts = false,
  isLoadingMoreServices = false,
  isLoadingMoreProducts = false,
  catalogueLoadError = false,
  onRetryCatalogue,
}: BusinessCatalogueSectionProps) {
  const t = useTranslations("business");
  const tRetry = useTranslations("errorPage");
  const searchParams = useSyncedSearchParams();
  const deepLinkEnabled = !editable && !previewOnly;
  const consumedDeepLinkRef = useRef<string | null>(null);
  const itemsGridRef = useRef<HTMLDivElement>(null);
  const scrollToCatalogueItems = useRef(false);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState<CatalogueTab>("services");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<CatalogueItem | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [deletePendingEntry, setDeletePendingEntry] = useState<CatalogueItem | null>(
    null,
  );
  const [isDeletingItem, setIsDeletingItem] = useState(false);

  const stripItemFromUrl = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (!params.has(CATALOG_ITEM_QUERY_PARAM)) return;
    params.delete(CATALOG_ITEM_QUERY_PARAM);
    replaceBrowserUrl(params.toString());
  }, [searchParams]);

  const syncItemToUrl = useCallback(
    (entry: CatalogueItem) => {
      const key = catalogItemStorageKey(entry);
      const params = new URLSearchParams(searchParams.toString());
      if (params.get(CATALOG_ITEM_QUERY_PARAM) === key) return;
      params.set(CATALOG_ITEM_QUERY_PARAM, key);
      replaceBrowserUrl(params.toString());
    },
    [searchParams],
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
    scrollToCatalogueItems.current = true;
    startTransition(() => {
      setActiveTab(view.tab);
      setActiveCategory(view.category);
      setSelectedEntry(view.entry);
      setDetailOpen(true);
    });
  }, [
    businessId,
    deepLinkEnabled,
    hasMoreProducts,
    hasMoreServices,
    infiniteEnabled,
    isLoadingMoreProducts,
    isLoadingMoreServices,
    loadMoreProducts,
    loadMoreServices,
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

  const handleDeleteItem = async (entry: CatalogueItem) => {
    if (!onDeleteItem) return;
    const deleted = await onDeleteItem(entry);
    if (deleted) {
      setDetailOpen(false);
      setSelectedEntry(null);
    }
    return deleted;
  };

  const requestDeleteItem = (entry: CatalogueItem) => {
    if (!onDeleteItem) return;
    setDeletePendingEntry(entry);
  };

  const confirmDeleteItem = async () => {
    if (!deletePendingEntry || isDeletingItem) return;
    setIsDeletingItem(true);
    try {
      const deleted = await handleDeleteItem(deletePendingEntry);
      if (deleted) {
        setDeletePendingEntry(null);
      }
    } finally {
      setIsDeletingItem(false);
    }
  };

  const handleDeleteAllItemsInCategory = () => {
    if (
      effectiveCategory == null ||
      visibleItems.length === 0 ||
      !onDeleteAllItemsInCategory
    ) {
      return;
    }

    void onDeleteAllItemsInCategory(
      visibleItems,
      effectiveCategory,
      formatCategory(effectiveCategory),
      activeTab,
    ).then((deleted) => {
      if (deleted) {
        setDetailOpen(false);
        setSelectedEntry(null);
      }
    });
  };

  const showDeleteAllInCategory =
    editable &&
    Boolean(onDeleteAllItemsInCategory) &&
    Boolean(deleteAllItemsInCategoryLabel) &&
    effectiveCategory != null &&
    !isCatalogOtherCategory(effectiveCategory) &&
    visibleItems.length > 0;

  const isEntryEditing = (entry: CatalogueItem) =>
    activeCatalogEdit != null &&
    entry.item.id === activeCatalogEdit.id &&
    entry.kind === activeCatalogEdit.kind;

  const handleAddActive = () => {
    if (editable && definedCategories.length === 0) {
      onManageCategories?.(activeTab);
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
      <section id="catalogue" className="mb-4 border-b border-brand-border pb-4 sm:mb-6 sm:pb-6">
        <div className="flex flex-col gap-2 sm:gap-4">
          <div className="hidden min-w-0 sm:flex sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div className="space-y-1">
              <h2 className="font-mono text-xs font-black uppercase tracking-[0.12em] text-brand-text">
                {t("catalogue.title")}
              </h2>
              <p className="text-sm text-brand-muted">{t("catalogue.subtitle")}</p>
            </div>
            <SegmentedControl
              value={activeTab}
              onChange={selectTab}
              options={[
                { value: "services" as const, label: t("catalogue.tabs.services") },
                { value: "shop" as const, label: t("catalogue.tabs.products") },
              ]}
              ariaLabel={t("catalogue.title")}
              className="w-fit shrink-0 self-start"
              compact
              size="sm"
              scrollable
            />
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-border/50 bg-muted/25 p-2 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
            <h2 className="sr-only">{t("catalogue.title")}</h2>

            <SegmentedControl
              value={activeTab}
              onChange={selectTab}
              options={[
                { value: "services" as const, label: t("catalogue.tabs.services") },
                { value: "shop" as const, label: t("catalogue.tabs.products") },
              ]}
              ariaLabel={t("catalogue.title")}
              className="w-full sm:hidden"
              compact
              size="sm"
              stretch
            />

            {categoryOptions.length > 0 && effectiveCategory != null ? (
              <div className="flex flex-wrap items-center gap-2">
                <SegmentedControl
                  value={effectiveCategory}
                  onChange={selectCategory}
                  options={categoryOptions.map((category) => ({
                    value: category,
                    label: formatCategory(category),
                    ariaLabel: t("catalogue.selectCategory", {
                      category: formatCategory(category),
                    }),
                  }))}
                  ariaLabel={t("catalogue.categoryFilter")}
                  className="min-w-0 flex-1 sm:hidden"
                  compact
                  size="sm"
                  variant="chips"
                  scrollable
                />
                <SegmentedControl
                  value={effectiveCategory}
                  onChange={selectCategory}
                  options={categoryOptions.map((category) => ({
                    value: category,
                    label: formatCategory(category),
                    ariaLabel: t("catalogue.selectCategory", {
                      category: formatCategory(category),
                    }),
                  }))}
                  ariaLabel={t("catalogue.categoryFilter")}
                  className="hidden w-fit max-w-full sm:flex"
                  compact
                  size="sm"
                  scrollable
                />
                {showDeleteAllInCategory ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 shrink-0 gap-1.5 border-destructive/30 px-3 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={handleDeleteAllItemsInCategory}
                    aria-label={deleteAllItemsInCategoryLabel}
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                    <span className="max-sm:sr-only">{deleteAllItemsInCategoryLabel}</span>
                  </Button>
                ) : null}
              </div>
            ) : null}

            {editable ? (
              <CatalogueEditActions
                manageCategoriesLabel={manageCategoriesLabel}
                addLabel={addLabel}
                onManageCategories={onManageCategories}
                onAddActive={handleAddActive}
                activeTab={activeTab}
              />
            ) : null}
          </div>
        </div>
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
              onDelete={requestDeleteItem}
              editLabel={editLabel}
              deleteLabel={deleteItemLabel}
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
                  favoriteAction={
                    onAddToFavorites && isFavorite
                      ? {
                          isFavorite: isFavorite(entry),
                          onToggle: () => onAddToFavorites(entry),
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
        ) : catalogueLoadError ? (
          <DataLoadError
            title={t("catalogue.catalogueLoadError")}
            retryLabel={tRetry("tryAgain")}
            onRetry={onRetryCatalogue}
            className="business-card"
          />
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
        onAddToFavorites={editable ? undefined : onAddToFavorites}
        onAddToRequest={editable ? undefined : onAddToRequest}
        isFavorite={selectedEntry && isFavorite ? isFavorite(selectedEntry) : false}
        isInRequest={
          selectedEntry && isInRequest ? isInRequest(selectedEntry) : false
        }
      />
      <DashboardDeleteCatalogItemDialog
        open={deletePendingEntry != null}
        itemName={deletePendingEntry?.item.name ?? null}
        isDeleting={isDeletingItem}
        onOpenChange={(open) => {
          if (!open && !isDeletingItem) {
            setDeletePendingEntry(null);
          }
        }}
        onConfirm={() => void confirmDeleteItem()}
      />
    </>
  );
}
