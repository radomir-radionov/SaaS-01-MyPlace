"use client";

import { useCallback, useEffect, useMemo, useRef, useState, startTransition } from "react";
import dynamic from "next/dynamic";
import {
  ClipboardList,
  Package,
  Pencil,
  Plus,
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
import type { CatalogCategories, BusinessPublic, Product, Service } from "@/domains/business/schemas";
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
import { DashboardDeleteCatalogItemDialog } from "@/domains/business/components/dashboard-delete-catalog-item-dialog";
import { CatalogueAddItemTile } from "@/domains/business/components/catalogue-add-item-tile";
import { CATALOGUE_EDIT_CATEGORIES_BTN } from "@/domains/business/components/catalogue-edit-actions";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { DataLoadError } from "@/shared/components/data-load-error";
import { SegmentedControl } from "@/shared/components/segmented-control";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/components/ui/button";
import { Label } from "@/shared/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { SearchableSelect } from "@/shared/components/ui/searchable-select";

/** Plain select is enough for short lists; search helps from 9+ categories. */
const CATALOGUE_CATEGORY_SEARCHABLE_THRESHOLD = 8;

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
  business?: BusinessPublic;
  services: Service[];
  products: Product[];
  formatCategory: (category: string) => string;
  editable?: boolean;
  onAddService?: (category?: string) => void;
  onAddProduct?: (category?: string) => void;
  onEditItem?: (entry: CatalogueItem) => void;
  onDeleteItem?: (entry: CatalogueItem) => Promise<boolean>;
  addServiceLabel?: string;
  addProductLabel?: string;
  editLabel?: string;
  deleteItemLabel?: string;
  catalogCategories?: CatalogCategories | null;
  onManageCategories?: (tab: CatalogueTab) => void;
  manageCategoriesLabel?: string;
  addCategoryLabel?: string;
  noCategoriesMessage?: string;
  addItemNeedsCategoryHint?: string;
  preferredCategory?: string | null;
  onPreferredCategoryApplied?: () => void;
  /** Item currently open in the catalog edit dialog (page editor only). */
  activeCatalogEdit?: { kind: CatalogKind; id: number } | null;
  previewOnly?: boolean;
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
  business,
  services,
  products,
  formatCategory,
  editable = false,
  onAddService,
  onAddProduct,
  onEditItem,
  onDeleteItem,
  addServiceLabel,
  addProductLabel,
  editLabel,
  deleteItemLabel,
  catalogCategories = null,
  onManageCategories,
  manageCategoriesLabel,
  addCategoryLabel,
  noCategoriesMessage,
  addItemNeedsCategoryHint,
  preferredCategory = null,
  onPreferredCategoryApplied,
  activeCatalogEdit = null,
  previewOnly = false,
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

  const isEntryEditing = (entry: CatalogueItem) =>
    activeCatalogEdit != null &&
    entry.item.id === activeCatalogEdit.id &&
    entry.kind === activeCatalogEdit.kind;

  const canAddCatalogItem = !editable || definedCategories.length > 0;

  const handleAddActive = () => {
    if (!canAddCatalogItem) return;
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
  const showManageCategories = Boolean(
    editable && onManageCategories && manageCategoriesLabel,
  );
  const showAddTile = Boolean(editable && addLabel);

  const openManageCategories = () => onManageCategories?.(activeTab);

  const manageCategoriesButton = showManageCategories ? (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      data-cy={CATALOGUE_EDIT_CATEGORIES_BTN}
      className="size-8 shrink-0 text-brand-muted hover:text-brand-text"
      onClick={openManageCategories}
      aria-label={manageCategoriesLabel}
      title={manageCategoriesLabel}
    >
      <Pencil className="size-4" aria-hidden />
    </Button>
  ) : null;

  const showCategorySelect =
    categoryOptions.length > 0 && effectiveCategory != null;

  const showCategoryEditorPanel = Boolean(
    editable && showManageCategories && manageCategoriesLabel,
  );

  const tabOptions = [
    { value: "services" as const, label: t("catalogue.tabs.services") },
    { value: "shop" as const, label: t("catalogue.tabs.products") },
  ];

  return (
    <>
      <section
        id="catalogue"
        className="mb-4 flex flex-col gap-5 sm:mb-6 sm:gap-6"
      >
        <header className="business-page-section-title-block mb-2">
          <h2 className="business-page-section-title">
            {t("catalogue.title")}
          </h2>
        </header>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-4">
          <aside
            className={cn(
              "w-full shrink-0 rounded-xl border border-brand-border bg-muted/30 p-3 shadow-xs sm:p-4",
              "max-lg:grid max-lg:grid-cols-2 max-lg:gap-3",
              "lg:sticky lg:top-4 lg:flex lg:w-56 lg:flex-col lg:gap-4 xl:w-64",
            )}
          >
            <div className="flex min-w-0 flex-col gap-1.5 max-lg:col-span-2">
              <Label className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
                {t("catalogue.typeLabel")}
              </Label>
              <SegmentedControl
                value={activeTab}
                onChange={selectTab}
                options={tabOptions}
                ariaLabel={t("catalogue.typeLabel")}
                className="w-full"
                compact
                size="sm"
                stretch
              />
            </div>
            {showCategorySelect ? (
              <div className="flex min-w-0 flex-col gap-1.5 max-lg:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <Label
                    htmlFor="catalogue-category"
                    className="text-xs font-semibold uppercase tracking-wide text-brand-muted"
                  >
                    {t("catalogue.categoryLabel")}
                  </Label>
                  {manageCategoriesButton}
                </div>
                {categoryOptions.length > CATALOGUE_CATEGORY_SEARCHABLE_THRESHOLD ? (
                  <SearchableSelect
                    id="catalogue-category"
                    value={effectiveCategory}
                    onValueChange={selectCategory}
                    options={categoryOptions}
                    getOptionLabel={formatCategory}
                    aria-label={t("catalogue.categoryFilter")}
                    placeholder={t("catalogue.categoryLabel")}
                    emptyMessage={t("catalogue.categorySearchEmpty")}
                    className="w-full"
                  />
                ) : (
                  <Select value={effectiveCategory} onValueChange={selectCategory}>
                    <SelectTrigger
                      id="catalogue-category"
                      className="h-9 w-full"
                      aria-label={t("catalogue.categoryFilter")}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryOptions.map((category) => (
                        <SelectItem key={category} value={category}>
                          {formatCategory(category)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            ) : showCategoryEditorPanel ? (
              <div className="flex min-w-0 flex-col gap-2 max-lg:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
                    {t("catalogue.categoryLabel")}
                  </span>
                  {manageCategoriesButton}
                </div>
                {noCategoriesMessage ? (
                  <p className="text-sm text-brand-muted">{noCategoriesMessage}</p>
                ) : null}
                {addCategoryLabel ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 w-full gap-1.5"
                    onClick={openManageCategories}
                  >
                    <Plus className="size-4 shrink-0" aria-hidden />
                    {addCategoryLabel}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </aside>

          <div className="min-w-0 flex-1 space-y-3 lg:border-l lg:border-brand-border/70 lg:pl-4 xl:pl-5">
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
                  addLabel={showAddTile ? addLabel : undefined}
                  onAdd={showAddTile ? handleAddActive : undefined}
                  addDisabled={showAddTile && !canAddCatalogItem}
                  addDisabledHint={addItemNeedsCategoryHint}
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
              ) : showAddTile && addLabel ? (
                <div className={BUSINESS_CATALOGUE_GRID_CLASS}>
                  <CatalogueAddItemTile
                    label={addLabel}
                    onClick={handleAddActive}
                    disabled={!canAddCatalogItem}
                    disabledHint={addItemNeedsCategoryHint}
                  />
                </div>
              ) : (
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
              )
            )}
          </div>
        </div>
      </section>

      <BusinessCatalogueItemDetailDialog
        businessId={businessId}
        slug={slug}
        business={business}
        entry={selectedEntry}
        open={detailOpen}
        onOpenChange={handleDetailOpenChange}
        formatCategory={formatCategory}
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
