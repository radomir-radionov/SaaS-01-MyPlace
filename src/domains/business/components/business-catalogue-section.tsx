"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CatalogCategories, Product, Service } from "@/domains/business/schemas";
import type { CatalogKind } from "@/domains/business/hooks/use-dashboard-page-catalog-edit";
import {
  buildCatalogueItems,
  catalogCategoriesForTab,
  filterCatalogueByCategory,
  filterCatalogueByTab,
  listCatalogueCategories,
  paginateCatalogueItems,
  sortCatalogueItems,
  UNCATEGORIZED,
  type CatalogueTab,
} from "@/domains/business/components/business-catalogue-utils";
import { BusinessCatalogueItemCard } from "@/domains/business/components/business-catalogue-item-card";
import { BusinessCatalogueSortableGrid } from "@/domains/business/components/business-catalogue-sortable-grid";
import { useCatalogReorder } from "@/domains/business/hooks/use-catalog-reorder";
import { BusinessCatalogueItemDetailDialog } from "@/domains/business/components/business-catalogue-item-detail-dialog";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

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
  isItemInCart?: (entry: CatalogueItem) => boolean;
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
  isItemInCart,
}: BusinessCatalogueSectionProps) {
  const t = useTranslations("business");
  const itemsGridRef = useRef<HTMLDivElement>(null);
  const scrollToItemsOnPageChange = useRef(false);
  const [activeTab, setActiveTab] = useState<CatalogueTab>("services");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedEntry, setSelectedEntry] = useState<CatalogueItem | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const allItems = useMemo(
    () => buildCatalogueItems(services, products),
    [services, products],
  );

  const tabFilteredItems = useMemo(
    () => sortCatalogueItems(filterCatalogueByTab(allItems, activeTab)),
    [allItems, activeTab],
  );

  const customCategories = useMemo(
    () => catalogCategoriesForTab(catalogCategories, activeTab),
    [activeTab, catalogCategories],
  );

  const categoryOptions = useMemo(
    () => listCatalogueCategories(tabFilteredItems, customCategories),
    [customCategories, tabFilteredItems],
  );

  const effectiveCategory = useMemo(() => {
    if (categoryOptions.length === 0) return null;
    if (
      preferredCategory &&
      categoryOptions.includes(preferredCategory)
    ) {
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

  const pagination = useMemo(
    () => paginateCatalogueItems(visibleItems, currentPage),
    [visibleItems, currentPage],
  );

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
    if (!scrollToItemsOnPageChange.current) return;
    scrollToItemsOnPageChange.current = false;
    itemsGridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [currentPage]);

  const goToPage = (page: number) => {
    scrollToItemsOnPageChange.current = true;
    setCurrentPage(page);
  };

  const selectTab = (tab: CatalogueTab) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const selectCategory = (category: string) => {
    setActiveCategory(category);
    setCurrentPage(1);
  };

  const resetView = () => {
    setActiveTab("services");
    setCurrentPage(1);
  };

  const handleItemSelect = (entry: CatalogueItem) => {
    setSelectedEntry(entry);
    setDetailOpen(true);
  };

  const handleEditItem = (entry: CatalogueItem) => {
    onEditItem?.(entry);
  };

  const isEntryEditing = (entry: CatalogueItem) =>
    activeCatalogEdit != null &&
    entry.item.id === activeCatalogEdit.id &&
    entry.kind === activeCatalogEdit.kind;

  const handleAddActive = () => {
    const category =
      effectiveCategory && effectiveCategory !== UNCATEGORIZED
        ? effectiveCategory
        : undefined;
    if (activeTab === "services") {
      onAddService?.(category);
    } else {
      onAddProduct?.(category);
    }
  };

  const addLabel =
    activeTab === "services" ? addServiceLabel : addProductLabel;

  return (
    <>
      <section className="mb-6 border-b border-brand-border pb-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-1">
            <h2 className="font-mono text-xs font-black uppercase tracking-[0.12em] text-brand-text">
              {t("catalogue.title")}
            </h2>
            <p className="text-sm text-brand-muted">{t("catalogue.subtitle")}</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <div
              className="business-segmented-control"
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
            {editable && addLabel ? (
              <Button
                type="button"
                size="sm"
                className="shrink-0"
                onClick={handleAddActive}
              >
                <Plus className="mr-1 size-4" aria-hidden />
                {addLabel}
              </Button>
            ) : null}
          </div>
        </div>

        {categoryOptions.length > 0 || (editable && onAddCategory) ? (
          <div
            className="mt-5 flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label={t("catalogue.categoryFilter")}
          >
            {categoryOptions.length > 0 ? (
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
            ) : null}
            {editable && onAddCategory && addCategoryLabel ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="shrink-0"
                onClick={() => onAddCategory(activeTab)}
              >
                <Plus className="mr-1 size-4" aria-hidden />
                {addCategoryLabel}
              </Button>
            ) : null}
          </div>
        ) : null}
      </section>

      <div className="space-y-3">
        {visibleItems.length > 0 ? (
          editable ? (
            <BusinessCatalogueSortableGrid
              gridRef={itemsGridRef}
              pageItems={pagination.pageItems}
              visibleItems={visibleItems}
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onReorder={reorder}
              onPageChange={goToPage}
              onSelect={handleItemSelect}
              onEdit={handleEditItem}
              editLabel={editLabel}
              isEntryEditing={isEntryEditing}
            />
          ) : (
          <>
            <div
              ref={itemsGridRef}
              className="scroll-mt-20 grid grid-cols-1 items-start gap-5 md:grid-cols-2"
            >
              {pagination.pageItems.map((entry) => (
                <BusinessCatalogueItemCard
                  key={`${entry.kind}-${entry.item.id}`}
                  entry={entry}
                  onSelect={handleItemSelect}
                  onAddToCart={onAddToCart}
                  isInCart={isItemInCart?.(entry)}
                />
              ))}
            </div>
            {pagination.totalPages > 1 ? (
              <nav
                className="flex flex-wrap items-center justify-center gap-3 pt-2"
                aria-label={t("catalogue.pagination.pageOf", {
                  current: pagination.page,
                  total: pagination.totalPages,
                })}
              >
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="business-btn-secondary h-8 w-8 shrink-0"
                  disabled={pagination.page <= 1}
                  onClick={() => goToPage(pagination.page - 1)}
                  aria-label={t("catalogue.pagination.previous")}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                </Button>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand-muted">
                  {t("catalogue.pagination.pageOf", {
                    current: pagination.page,
                    total: pagination.totalPages,
                  })}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="business-btn-secondary h-8 w-8 shrink-0"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => goToPage(pagination.page + 1)}
                  aria-label={t("catalogue.pagination.next")}
                >
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </Button>
              </nav>
            ) : null}
          </>
          )
        ) : (
          <div className="business-card border-dashed py-20 text-center">
            <p className="italic text-brand-muted">{t("catalogue.empty")}</p>
            {editable && addLabel ? (
              <Button
                type="button"
                variant="link"
                className="mt-4"
                onClick={handleAddActive}
              >
                <Plus className="mr-1 size-4" aria-hidden />
                {addLabel}
              </Button>
            ) : (
              <button
                type="button"
                onClick={resetView}
                className="mt-4 text-xs font-bold uppercase tracking-widest text-brand-accent hover:underline"
              >
                {t("catalogue.reset")}
              </button>
            )}
          </div>
        )}
      </div>

      <BusinessCatalogueItemDetailDialog
        businessId={businessId}
        slug={slug}
        entry={selectedEntry}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        formatCategory={formatCategory}
        onEdit={
          editable && onEditItem && selectedEntry
            ? () => onEditItem(selectedEntry)
            : undefined
        }
        editLabel={editable ? editLabel : undefined}
        onAddToCart={editable ? undefined : onAddToCart}
      />
    </>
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
