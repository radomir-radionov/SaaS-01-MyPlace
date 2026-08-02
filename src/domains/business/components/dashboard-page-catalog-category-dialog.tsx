"use client";

import { Loader2, Plus, Trash2 } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { useTranslations } from "next-intl";

import type { CatalogueTab } from "@/domains/business/components/business-catalogue-utils";
import { isCatalogReservedCategory } from "@/domains/business/components/business-catalogue-utils";
import {
  dashboardDialogBodyScrollClass,
  dashboardDialogContentScrollClass,
  dashboardDialogFooterActionsClass,
  dashboardDialogFooterClass,
  dashboardDialogFormStackBottomClass,
  dashboardDialogHeaderClass,
} from "@/domains/business/components/dashboard-dialog-styles";
import type { CatalogCategoryDraftRow } from "@/domains/business/hooks/use-dashboard-catalog-categories";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTitleRow,
} from "@/shared/components/ui/dialog";
import { popupDialogContentClass } from "@/shared/components/ui/popup-layout";
import { Input } from "@/shared/components/ui/input";
import { cn } from "@/shared/lib/utils";

type CategoryDraftRow = {
  id: string;
  originalName: string | null;
  name: string;
};

type DashboardPageCatalogCategoryDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tab: CatalogueTab;
  categories: string[];
  formatCategory: (category: string) => string;
  onSave: (drafts: CatalogCategoryDraftRow[]) => Promise<void>;
  onRemoveCategory: (category: string) => Promise<boolean>;
  isSaving: boolean;
}>;

function createDraftRow(
  category: string | null,
  id?: string,
): CategoryDraftRow {
  return {
    id: id ?? `new-${crypto.randomUUID()}`,
    originalName: category,
    name: category ?? "",
  };
}

function draftsFromCategories(categories: string[]): CategoryDraftRow[] {
  return categories.map((category) => createDraftRow(category, category));
}

function toDraftPayload(rows: CategoryDraftRow[]): CatalogCategoryDraftRow[] {
  return rows.map((row) => ({
    originalName: row.originalName,
    name: row.name,
  }));
}

function rowsHaveChanges(
  rows: CategoryDraftRow[],
  initialCategories: string[],
): boolean {
  const initialRows = draftsFromCategories(initialCategories);
  if (rows.length !== initialRows.length) return true;

  return rows.some((row, index) => {
    const initial = initialRows[index];
    if (!initial) return true;
    if (row.originalName !== initial.originalName) return true;
    return row.name.trim() !== initial.name.trim();
  });
}

function rowsAreValid(rows: CategoryDraftRow[]): boolean {
  return rows.every((row) => {
    if (row.originalName != null && isCatalogReservedCategory(row.originalName)) {
      return true;
    }
    return row.name.trim().length > 0;
  });
}

function DashboardPageCatalogCategoriesForm({
  onOpenChange,
  tab,
  categories,
  formatCategory,
  onSave,
  onRemoveCategory,
  isSaving,
}: Omit<DashboardPageCatalogCategoryDialogProps, "open">) {
  const t = useTranslations("dashboard.pages.workspace");
  const listId = useId();
  const [rows, setRows] = useState<CategoryDraftRow[]>(() =>
    draftsFromCategories(categories),
  );
  const [removingCategory, setRemovingCategory] = useState<string | null>(null);

  const hasChanges = useMemo(
    () => rowsHaveChanges(rows, categories),
    [categories, rows],
  );
  const isValid = useMemo(() => rowsAreValid(rows), [rows]);
  const canSave = hasChanges && isValid && !isSaving && removingCategory == null;

  function updateRowName(id: string, name: string) {
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, name } : row)),
    );
  }

  function addRow() {
    setRows((current) => [...current, createDraftRow(null)]);
  }

  async function handleRemove(category: string) {
    if (isSaving || removingCategory != null) return;
    setRemovingCategory(category);
    try {
      const removed = await onRemoveCategory(category);
      if (removed) {
        setRows((current) =>
          current.filter(
            (row) =>
              row.originalName == null ||
              row.originalName.toLowerCase() !== category.toLowerCase(),
          ),
        );
      }
    } finally {
      setRemovingCategory(null);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSave) return;
    await onSave(toDraftPayload(rows));
  }

  function handleOpenChange(next: boolean) {
    if (isSaving || removingCategory != null) return;
    onOpenChange(next);
  }

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => void handleSubmit(event)}
    >
      <div
        className={cn(
          dashboardDialogBodyScrollClass,
          dashboardDialogFormStackBottomClass,
        )}
      >
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("editCategoriesEmpty")}</p>
        ) : (
          <ul className="grid gap-2" id={listId}>
            {rows.map((row) => {
              const isOther =
                row.originalName != null && isCatalogReservedCategory(row.originalName);
              const displayName =
                isOther && row.originalName != null
                  ? formatCategory(row.originalName)
                  : row.name;
              const isRemoving =
                row.originalName != null && removingCategory === row.originalName;
              const canDelete =
                row.originalName != null &&
                !isCatalogReservedCategory(row.originalName);

              return (
                <li key={row.id} className="flex items-center gap-2">
                  <Input
                    value={displayName}
                    onChange={(event) => updateRowName(row.id, event.target.value)}
                    placeholder={t("categoryNamePlaceholder")}
                    readOnly={isOther}
                    disabled={isSaving || isRemoving}
                    aria-label={t("categoryNameLabel")}
                    className="min-w-0 flex-1"
                  />
                  {canDelete ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-9 shrink-0 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => void handleRemove(row.originalName!)}
                      disabled={isSaving || removingCategory != null}
                      aria-label={t("removeCategory", {
                        category: formatCategory(row.originalName!),
                      })}
                    >
                      {isRemoving ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden />
                      ) : (
                        <Trash2 className="size-4" aria-hidden />
                      )}
                    </Button>
                  ) : (
                    <span className="size-9 shrink-0" aria-hidden />
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-3 gap-1.5"
          onClick={addRow}
          disabled={isSaving || removingCategory != null}
        >
          <Plus className="size-4" aria-hidden />
          {t("editCategoriesAddRow")}
        </Button>
      </div>
      <DialogFooter
        className={cn(dashboardDialogFooterClass, dashboardDialogFooterActionsClass)}
      >
        <Button
          type="button"
          variant="outline"
          onClick={() => handleOpenChange(false)}
          disabled={isSaving || removingCategory != null}
        >
          {t("cancel")}
        </Button>
        <Button type="submit" variant="gradient" disabled={!canSave}>
          {isSaving ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              {t("saving")}
            </>
          ) : (
            t("editCategoriesSave")
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function DashboardPageCatalogCategoryDialog({
  open,
  onOpenChange,
  tab,
  categories,
  ...formProps
}: DashboardPageCatalogCategoryDialogProps) {
  const t = useTranslations("dashboard.pages.workspace");
  const title =
    tab === "services"
      ? t("editCategoriesTitleServices")
      : t("editCategoriesTitleProducts");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "flex max-h-[90vh] max-w-md flex-col rounded-xl",
          popupDialogContentClass,
          dashboardDialogContentScrollClass,
        )}
      >
        <DialogHeader className={dashboardDialogHeaderClass}>
          <DialogTitleRow>
            <DialogTitle>{title}</DialogTitle>
          </DialogTitleRow>
        </DialogHeader>
        {open ? (
          <DashboardPageCatalogCategoriesForm
            key={`${tab}-${categories.join("|")}`}
            onOpenChange={onOpenChange}
            tab={tab}
            categories={categories}
            {...formProps}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
