"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import {
  catalogueCategoryToApi,
  type CatalogueItem,
  type CatalogueTab,
} from "@/domains/business/components/business-catalogue-utils";
import { useReorderCatalog } from "@/domains/business/mutations";

type UseCatalogReorderOptions = {
  businessId: number;
  activeTab: CatalogueTab;
  effectiveCategory: string | null;
  visibleItems: CatalogueItem[];
};

export function useCatalogReorder({
  businessId,
  activeTab,
  effectiveCategory,
  visibleItems,
}: UseCatalogReorderOptions) {
  const t = useTranslations("business");
  const reorderMutation = useReorderCatalog(businessId);

  const reorder = useCallback(
    async (fromGlobalIndex: number, toGlobalIndex: number) => {
      if (effectiveCategory === null) return;
      if (fromGlobalIndex === toGlobalIndex) return;
      if (
        fromGlobalIndex < 0 ||
        toGlobalIndex < 0 ||
        fromGlobalIndex >= visibleItems.length ||
        toGlobalIndex >= visibleItems.length
      ) {
        return;
      }

      const next = [...visibleItems];
      const [moved] = next.splice(fromGlobalIndex, 1);
      if (!moved) return;
      next.splice(toGlobalIndex, 0, moved);

      const kind = activeTab === "services" ? "service" : "product";
      const orderedIds = next.map((entry) => entry.item.id);

      reorderMutation.mutate(
        {
          kind,
          category: catalogueCategoryToApi(effectiveCategory),
          orderedIds,
        },
        {
          onError: () => {
            toast.error(t("catalogue.reorderFailed"));
          },
        },
      );
    },
    [activeTab, effectiveCategory, reorderMutation, t, visibleItems],
  );

  return { reorder };
}
