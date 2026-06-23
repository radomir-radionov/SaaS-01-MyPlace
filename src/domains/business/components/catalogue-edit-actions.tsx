"use client";

import { Pencil, Plus } from "lucide-react";

import type { CatalogueTab } from "@/domains/business/components/business-catalogue-utils";
import { Button } from "@/shared/components/ui/button";

export const CATALOGUE_EDIT_CATEGORIES_BTN = "catalog-edit-categories-btn";
export const CATALOGUE_ADD_ITEM_BTN = "catalog-add-item-btn";

export type CatalogueEditActionsVisibilityInput = Readonly<{
  manageCategoriesLabel?: string;
  addLabel?: string;
  onManageCategories?: (tab: CatalogueTab) => void;
}>;

export function getCatalogueEditActionsVisibility({
  manageCategoriesLabel,
  addLabel,
  onManageCategories,
}: CatalogueEditActionsVisibilityInput) {
  return {
    showCategory: Boolean(onManageCategories && manageCategoriesLabel),
    showItem: Boolean(addLabel),
  };
}

type CatalogueEditActionsProps = CatalogueEditActionsVisibilityInput &
  Readonly<{
    onAddActive: () => void;
    activeTab: CatalogueTab;
  }>;

export function CatalogueEditActions({
  manageCategoriesLabel,
  addLabel,
  onManageCategories,
  onAddActive,
  activeTab,
}: CatalogueEditActionsProps) {
  const { showCategory, showItem } = getCatalogueEditActionsVisibility({
    manageCategoriesLabel,
    addLabel,
    onManageCategories,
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
          data-cy={CATALOGUE_EDIT_CATEGORIES_BTN}
          className="h-8 w-auto shrink-0 gap-1.5 px-3"
          onClick={() => onManageCategories!(activeTab)}
          aria-label={manageCategoriesLabel}
          title={manageCategoriesLabel}
        >
          <Pencil className="size-4" aria-hidden />
          <span>{manageCategoriesLabel}</span>
        </Button>
      ) : null}
      {showItem ? (
        <Button
          type="button"
          size="sm"
          data-cy={CATALOGUE_ADD_ITEM_BTN}
          className="h-8 w-auto shrink-0 gap-1.5 px-3"
          onClick={onAddActive}
          aria-label={addLabel}
          title={addLabel}
        >
          <Plus className="size-4" aria-hidden />
          <span>{addLabel}</span>
        </Button>
      ) : null}
    </div>
  );
}
