"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import {
  buildCatalogueItems,
  filterCatalogueByTab,
  listCatalogueCategories,
  type CatalogueTab,
} from "@/domains/business/components/business-catalogue-utils";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";
import { useUpdateBusiness } from "@/domains/business/mutations";
import type {
  BusinessPublic,
  CatalogCategories,
  Product,
  Service,
} from "@/domains/business/schemas";
import { useRouter } from "@/shared/i18n/navigation";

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
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pendingTab, setPendingTab] = useState<CatalogueTab>("services");
  const [preferredCategory, setPreferredCategory] = useState<string | null>(null);

  const openAddCategory = useCallback((tab: CatalogueTab) => {
    setPendingTab(tab);
    setDialogOpen(true);
  }, []);

  const addCategory = useCallback(
    async (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;

      const key = pendingTab === "services" ? "services" : "products";
      const current = business.catalogCategories ?? emptyCatalogCategories();
      const stored = categoriesForTab(current, pendingTab);
      const fromItems = listCatalogueCategories(
        filterCatalogueByTab(buildCatalogueItems(services, products), pendingTab),
      );
      const duplicate = [...stored, ...fromItems].some(
        (category) => category.toLowerCase() === trimmed.toLowerCase(),
      );
      if (duplicate) {
        toast.error(t("categoryDuplicate"));
        return;
      }

      if (
        subscription &&
        subscription.usage.categories >= subscription.limits.maxCategories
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
        await updateBusiness.mutateAsync({
          catalogCategories: {
            ...current,
            [key]: [...stored, trimmed],
          },
        });
        setPreferredCategory(trimmed);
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
    ],
  );

  const clearPreferredCategory = useCallback(() => {
    setPreferredCategory(null);
  }, []);

  return {
    dialogOpen,
    setDialogOpen,
    pendingTab,
    openAddCategory,
    addCategory,
    preferredCategory,
    clearPreferredCategory,
    isSaving: updateBusiness.isPending,
  };
}
