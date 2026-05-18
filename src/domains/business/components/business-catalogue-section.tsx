"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Good, Service } from "@/domains/business/schemas";
import {
  buildCatalogueItems,
  filterCatalogueByCategory,
  filterCatalogueByTab,
  listCatalogueCategories,
  paginateCatalogueItems,
  type CatalogueTab,
} from "@/domains/business/components/business-catalogue-utils";
import { BusinessCatalogueItemCard } from "@/domains/business/components/business-catalogue-item-card";
import { BusinessCatalogueItemDetailDialog } from "@/domains/business/components/business-catalogue-item-detail-dialog";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

export type BusinessCatalogueSectionProps = {
  businessId: number;
  slug: string;
  services: Service[];
  goods: Good[];
  formatCategory: (category: string) => string;
};

export function BusinessCatalogueSection({
  businessId,
  slug,
  services,
  goods,
  formatCategory,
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
    () => buildCatalogueItems(services, goods),
    [services, goods],
  );

  const tabFilteredItems = useMemo(
    () => filterCatalogueByTab(allItems, activeTab),
    [allItems, activeTab],
  );

  const categoryOptions = useMemo(
    () => listCatalogueCategories(tabFilteredItems),
    [tabFilteredItems],
  );

  const effectiveCategory = useMemo(() => {
    if (categoryOptions.length === 0) return null;
    if (activeCategory && categoryOptions.includes(activeCategory)) {
      return activeCategory;
    }
    return categoryOptions[0];
  }, [activeCategory, categoryOptions]);

  const visibleItems = useMemo(() => {
    if (effectiveCategory === null) return [];
    return filterCatalogueByCategory(tabFilteredItems, effectiveCategory);
  }, [effectiveCategory, tabFilteredItems]);

  const pagination = useMemo(
    () => paginateCatalogueItems(visibleItems, currentPage),
    [visibleItems, currentPage],
  );

  useEffect(() => {
    const categories = listCatalogueCategories(
      filterCatalogueByTab(allItems, activeTab),
    );
    setActiveCategory(categories[0] ?? null);
  }, [activeTab, allItems]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, effectiveCategory, services, goods]);

  useEffect(() => {
    if (!scrollToItemsOnPageChange.current) return;
    scrollToItemsOnPageChange.current = false;
    itemsGridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [currentPage]);

  const goToPage = (page: number) => {
    scrollToItemsOnPageChange.current = true;
    setCurrentPage(page);
  };

  const resetView = () => {
    setActiveTab("services");
  };

  const handleItemSelect = (entry: CatalogueItem) => {
    setSelectedEntry(entry);
    setDetailOpen(true);
  };

  return (
    <>
      <section className="mb-10 border-b border-brand-border pb-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-1">
            <h2 className="font-mono text-xs font-black uppercase tracking-[0.12em] text-brand-text">
              {t("catalogue.title")}
            </h2>
            <p className="text-sm text-brand-muted">{t("catalogue.subtitle")}</p>
          </div>
          <div
            className="business-segmented-control shrink-0"
            role="tablist"
            aria-label={t("catalogue.title")}
          >
            <SegmentButton
              active={activeTab === "services"}
              onClick={() => setActiveTab("services")}
              label={t("catalogue.tabs.services")}
            />
            <SegmentButton
              active={activeTab === "shop"}
              onClick={() => setActiveTab("shop")}
              label={t("catalogue.tabs.goods")}
            />
          </div>
        </div>

        {categoryOptions.length > 0 ? (
          <div
            className="business-filter-scroll mt-5"
            role="tablist"
            aria-label={t("catalogue.categoryFilter")}
          >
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
                  onClick={() => setActiveCategory(category)}
                />
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <div className="space-y-4">
        {visibleItems.length > 0 ? (
          <>
            <div
              ref={itemsGridRef}
              className="scroll-mt-20 grid grid-cols-1 gap-6 md:grid-cols-2"
            >
              {pagination.pageItems.map((entry) => (
                <BusinessCatalogueItemCard
                  key={`${entry.kind}-${entry.item.id}`}
                  entry={entry}
                  onSelect={handleItemSelect}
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
        ) : (
          <div className="business-card border-dashed py-20 text-center">
            <p className="italic text-brand-muted">{t("catalogue.empty")}</p>
            <button
              type="button"
              onClick={resetView}
              className="mt-4 text-xs font-bold uppercase tracking-widest text-brand-accent hover:underline"
            >
              {t("catalogue.reset")}
            </button>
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
