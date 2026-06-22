"use client";

import { Plus } from "lucide-react";

import type { CatalogueTab } from "@/domains/business/components/business-catalogue-utils";
import { Button } from "@/shared/components/ui/button";

export const CATALOGUE_ADD_CATEGORY_BTN = "catalog-add-category-btn";
export const CATALOGUE_ADD_ITEM_BTN = "catalog-add-item-btn";

export type CatalogueEditActionsVisibilityInput = Readonly<{
  addCategoryLabel?: string;
  addLabel?: string;
  onAddCategory?: (tab: CatalogueTab) => void;
}>;

export function getCatalogueEditActionsVisibility({
  addCategoryLabel,
  addLabel,
  onAddCategory,
}: CatalogueEditActionsVisibilityInput) {
  return {
    showCategory: Boolean(onAddCategory && addCategoryLabel),
    showItem: Boolean(addLabel),
  };
}

type CatalogueEditActionsProps = CatalogueEditActionsVisibilityInput &
  Readonly<{
    onAddActive: () => void;
    activeTab: CatalogueTab;
  }>;

export function CatalogueEditActions({
  addCategoryLabel,
  addLabel,
  onAddCategory,
  onAddActive,
  activeTab,
}: CatalogueEditActionsProps) {
  const { showCategory, showItem } = getCatalogueEditActionsVisibility({
    addCategoryLabel,
    addLabel,
    onAddCategory,
  });

  if (!showCategory && !showItem) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {showCategory ? (
        <Button
          type="button"
          size="sm"
          data-cy={CATALOGUE_ADD_CATEGORY_BTN}
          className="size-8 shrink-0 p-0 sm:h-9 sm:w-auto sm:px-4"
          onClick={() => onAddCategory!(activeTab)}
          aria-label={addCategoryLabel}
          title={addCategoryLabel}
        >
          <Plus className="size-4 sm:mr-1" aria-hidden />
          <span className="hidden sm:inline">{addCategoryLabel}</span>
        </Button>
      ) : null}
      {showItem ? (
        <Button
          type="button"
          size="sm"
          data-cy={CATALOGUE_ADD_ITEM_BTN}
          className="size-8 shrink-0 p-0 sm:h-9 sm:w-auto sm:px-4"
          onClick={onAddActive}
          aria-label={addLabel}
          title={addLabel}
        >
          <Plus className="size-4 sm:mr-1" aria-hidden />
          <span className="hidden sm:inline">{addLabel}</span>
        </Button>
      ) : null}
    </div>
  );
}
