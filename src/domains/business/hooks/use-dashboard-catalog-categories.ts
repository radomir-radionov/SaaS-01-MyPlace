"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import {
  buildCatalogueItems,
  catalogueCategoryToApi,
  CATALOG_CATEGORY_OTHER,
  filterCatalogueByCategory,
  filterCatalogueByTab,
  isCatalogOtherCategory,
  listCatalogueCategories,
  listDefinedCatalogCategories,
  UNCATEGORIZED,
  type CatalogueTab,
} from "@/domains/business/components/business-catalogue-utils";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";
import { countDefinedCatalogCategorySlots } from "@/domains/business/lib/catalog-category-slots";
import {
  useUpdateBusiness,
  useUpdateProduct,
  useUpdateService,
} from "@/domains/business/mutations";
import type {
  BusinessPublic,
  CatalogCategories,
  Product,
  Service,
} from "@/domains/business/schemas";
import { useRouter } from "@/shared/i18n/navigation";

export type CatalogCategoryDraftRow = Readonly<{
  originalName: string | null;
  name: string;
}>;

function emptyCatalogCategories(): CatalogCategories {
  return { services: [], products: [] };
}

function categoriesForTab(
  catalogCategories: CatalogCategories | null | undefined,
  tab: CatalogueTab,
): string[] {
  const base = catalogCategories ?? emptyCatalogCategories();
  return tab === "services" ? base.services : base.products;
}

function namesEqual(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

export function getManageCategoriesForTab(
  catalogCategories: CatalogCategories | null | undefined,
  services: Service[],
  products: Product[],
  tab: CatalogueTab,
): string[] {
  const defined = listDefinedCatalogCategories(catalogCategories, tab);
  const tabItems = filterCatalogueByTab(
    buildCatalogueItems(services, products),
    tab,
  );
  return listCatalogueCategories(tabItems, defined).filter(
    (category) => category !== UNCATEGORIZED,
  );
}

export function useDashboardCatalogCategories(
  business: BusinessPublic,
  slug: string,
  services: Service[],
  products: Product[],
  previewOnly = false,
) {
  const t = useTranslations("dashboard.pages.workspace");
  const tLimits = useTranslations("dashboard.limits");
  const router = useRouter();
  const { subscription } = useDashboardWorkspace();
  const updateBusiness = useUpdateBusiness(business.id, slug);
  const updateService = useUpdateService(business.id);
  const updateProduct = useUpdateProduct(business.id);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pendingTab, setPendingTab] = useState<CatalogueTab>("services");
  const [preferredCategory, setPreferredCategory] = useState<string | null>(null);

  const openManageCategories = useCallback((tab: CatalogueTab) => {
    setPendingTab(tab);
    setDialogOpen(true);
  }, []);

  const getManageCategories = useCallback(
    (tab: CatalogueTab) =>
      getManageCategoriesForTab(
        business.catalogCategories,
        services,
        products,
        tab,
      ),
    [business.catalogCategories, products, services],
  );

  const saveCategoryChanges = useCallback(
    async (drafts: CatalogCategoryDraftRow[]) => {
      const key = pendingTab === "services" ? "services" : "products";
      const current = business.catalogCategories ?? emptyCatalogCategories();
      const stored = categoriesForTab(current, pendingTab);
      const tabItems = filterCatalogueByTab(
        buildCatalogueItems(services, products),
        pendingTab,
      );

      const rows = drafts.map((draft) => ({
        originalName: draft.originalName,
        name: draft.name.trim(),
      }));

      for (const row of rows) {
        if (row.originalName != null && row.name.length === 0) {
          toast.error(t("categoryNameRequired"));
          return;
        }
      }

      const finalRows = rows.filter((row) => row.name.length > 0);
      const seenNames = new Set<string>();
      for (const row of finalRows) {
        const lower = row.name.toLowerCase();
        if (seenNames.has(lower)) {
          toast.error(t("categoryDuplicate"));
          return;
        }
        seenNames.add(lower);
      }

      const renames = new Map<string, string>();
      for (const row of finalRows) {
        if (row.originalName == null || isCatalogOtherCategory(row.originalName)) {
          continue;
        }
        if (!namesEqual(row.originalName, row.name)) {
          renames.set(row.originalName, row.name);
        }
      }

      const newCategories = finalRows
        .filter((row) => row.originalName == null)
        .map((row) => row.name);

      let nextStored = [...stored];
      for (const [oldName, newName] of renames) {
        const index = nextStored.findIndex((name) => namesEqual(name, oldName));
        if (index >= 0) {
          nextStored[index] = newName;
        }
      }

      for (const row of finalRows) {
        if (row.originalName == null) {
          if (!nextStored.some((name) => namesEqual(name, row.name))) {
            nextStored.push(row.name);
          }
          continue;
        }

        const wasInStored = stored.some((name) =>
          namesEqual(name, row.originalName!),
        );
        const isRenamed = renames.has(row.originalName);
        if (!wasInStored && isRenamed) {
          if (!nextStored.some((name) => namesEqual(name, row.name))) {
            nextStored.push(row.name);
          }
        }
      }

      const slotsChanged =
        JSON.stringify(stored) !== JSON.stringify(nextStored);

      const hasItemRenames = renames.size > 0;
      const hasNewCategories = newCategories.length > 0;

      if (!hasItemRenames && !hasNewCategories && !slotsChanged) {
        setDialogOpen(false);
        return;
      }

      const nextCatalog: CatalogCategories = {
        ...current,
        [key]: nextStored,
      };
      const currentTotal = countDefinedCatalogCategorySlots(current);
      const nextTotal = countDefinedCatalogCategorySlots(nextCatalog);
      const netNewSlots = nextTotal - currentTotal;

      if (
        netNewSlots > 0 &&
        subscription &&
        subscription.usage.categories + netNewSlots > subscription.limits.maxCategories
      ) {
        toast.error(tLimits("categories"), {
          action: {
            label: tLimits("upgradeCta"),
            onClick: () => router.push("/pricing"),
          },
        });
        return;
      }

      if (previewOnly) {
        toast.info(t("previewSaveNotice"));
        setDialogOpen(false);
        return;
      }

      try {
        for (const [oldName, newName] of renames) {
          const itemsInCategory = filterCatalogueByCategory(tabItems, oldName);
          for (const entry of itemsInCategory) {
            if (entry.kind === "service") {
              await updateService.mutateAsync({
                id: entry.item.id,
                category: newName,
              });
            } else {
              await updateProduct.mutateAsync({
                id: entry.item.id,
                category: newName,
              });
            }
          }
        }

        if (slotsChanged) {
          await updateBusiness.mutateAsync({
            catalogCategories: nextCatalog,
          });
        }

        const firstRename = renames.values().next().value;
        const firstNew = newCategories[0];
        setPreferredCategory(firstRename ?? firstNew ?? null);
        toast.success(t("saveSuccess"));
        setDialogOpen(false);
      } catch {
        toast.error(t("saveError"));
      }
    },
    [
      business.catalogCategories,
      pendingTab,
      previewOnly,
      products,
      router,
      services,
      subscription,
      t,
      tLimits,
      updateBusiness,
      updateProduct,
      updateService,
    ],
  );

  const clearPreferredCategory = useCallback(() => {
    setPreferredCategory(null);
  }, []);

  const moveAllItemsToOtherCategory = useCallback(
    async (
      items: ReadonlyArray<{ id: number; kind: "service" | "product" }>,
      sourceCategory: string,
      categoryLabel: string,
      tab: CatalogueTab,
    ): Promise<boolean> => {
      if (items.length === 0 || isCatalogOtherCategory(sourceCategory)) {
        return false;
      }

      if (previewOnly) {
        toast.info(t("previewSaveNotice"));
        return false;
      }

      const key = tab === "services" ? "services" : "products";
      const current = business.catalogCategories ?? emptyCatalogCategories();
      const stored = categoriesForTab(current, tab);
      const sourceApiName = catalogueCategoryToApi(sourceCategory);
      const removesDefined =
        sourceApiName != null &&
        stored.some((name) => name.toLowerCase() === sourceApiName.toLowerCase());
      const needsOtherCategory = !stored.some((name) => isCatalogOtherCategory(name));
      const increasesCategorySlots = needsOtherCategory && !removesDefined;

      if (
        increasesCategorySlots &&
        subscription &&
        subscription.usage.categories >= subscription.limits.maxCategories
      ) {
        toast.error(tLimits("categories"), {
          action: {
            label: tLimits("upgradeCta"),
            onClick: () => router.push("/pricing"),
          },
        });
        return false;
      }

      const confirmMessage = t("deleteAllItemsInCategoryConfirm", {
        category: categoryLabel,
        count: items.length,
      });
      if (!window.confirm(confirmMessage)) return false;

      try {
        for (const { id, kind } of items) {
          if (kind === "service") {
            await updateService.mutateAsync({ id, category: CATALOG_CATEGORY_OTHER });
          } else {
            await updateProduct.mutateAsync({ id, category: CATALOG_CATEGORY_OTHER });
          }
        }

        let nextStored = [...stored];
        let categoriesChanged = false;

        if (removesDefined && sourceApiName) {
          const filtered = nextStored.filter(
            (name) => name.toLowerCase() !== sourceApiName.toLowerCase(),
          );
          if (filtered.length !== nextStored.length) {
            nextStored = filtered;
            categoriesChanged = true;
          }
        }

        if (needsOtherCategory) {
          nextStored = [...nextStored, CATALOG_CATEGORY_OTHER];
          categoriesChanged = true;
        }

        if (categoriesChanged) {
          await updateBusiness.mutateAsync({
            catalogCategories: {
              ...current,
              [key]: nextStored,
            },
          });
        }

        setPreferredCategory(CATALOG_CATEGORY_OTHER);
        toast.success(t("saveSuccess"));
        return true;
      } catch {
        toast.error(t("saveError"));
        return false;
      }
    },
    [
      business.catalogCategories,
      previewOnly,
      router,
      subscription,
      t,
      tLimits,
      updateBusiness,
      updateProduct,
      updateService,
    ],
  );

  const removeCategory = useCallback(
    async (
      category: string,
      categoryLabel: string,
      items: ReadonlyArray<{ id: number; kind: "service" | "product" }>,
      tab: CatalogueTab,
    ): Promise<boolean> => {
      if (isCatalogOtherCategory(category)) return false;

      if (items.length > 0) {
        return moveAllItemsToOtherCategory(items, category, categoryLabel, tab);
      }

      if (previewOnly) {
        toast.info(t("previewSaveNotice"));
        return false;
      }

      const apiName = catalogueCategoryToApi(category);
      if (!apiName) return false;

      const key = tab === "services" ? "services" : "products";
      const current = business.catalogCategories ?? emptyCatalogCategories();
      const stored = categoriesForTab(current, tab);
      const filtered = stored.filter(
        (name) => name.toLowerCase() !== apiName.toLowerCase(),
      );
      if (filtered.length === stored.length) return false;

      const confirmMessage = t("removeCategoryConfirm", { category: categoryLabel });
      if (!window.confirm(confirmMessage)) return false;

      try {
        await updateBusiness.mutateAsync({
          catalogCategories: {
            ...current,
            [key]: filtered,
          },
        });
        toast.success(t("saveSuccess"));
        return true;
      } catch {
        toast.error(t("saveError"));
        return false;
      }
    },
    [
      business.catalogCategories,
      moveAllItemsToOtherCategory,
      previewOnly,
      t,
      updateBusiness,
    ],
  );

  return {
    dialogOpen,
    setDialogOpen,
    pendingTab,
    openManageCategories,
    getManageCategories,
    saveCategoryChanges,
    moveAllItemsToOtherCategory,
    removeCategory,
    preferredCategory,
    clearPreferredCategory,
    isSaving:
      updateBusiness.isPending ||
      updateService.isPending ||
      updateProduct.isPending,
  };
}
