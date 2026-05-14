"use client";

import { useTranslations } from "next-intl";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";

export function DashboardOverviewRoleBanner() {
  const t = useTranslations("dashboard.workspace");
  const {
    isLoading,
    error,
    businesses,
    isViewerOnlyEverywhere,
    canEditCatalogSomewhere,
  } = useDashboardWorkspace();

  if (isLoading || error) return null;

  if (businesses.length === 0) {
    return (
      <div
        className="max-w-3xl rounded-lg border border-dashed bg-muted/40 px-4 py-3 text-sm"
        role="status"
      >
        <p className="font-medium">{t("noBusinessesTitle")}</p>
        <p className="mt-1 text-muted-foreground">{t("noBusinessesDescription")}</p>
      </div>
    );
  }

  if (isViewerOnlyEverywhere) {
    return (
      <div
        className="max-w-3xl rounded-lg border bg-muted/40 px-4 py-3 text-sm"
        role="status"
      >
        <p className="font-medium">{t("viewerTitle")}</p>
        <p className="mt-1 text-muted-foreground">{t("viewerDescription")}</p>
      </div>
    );
  }

  if (!canEditCatalogSomewhere) return null;

  return null;
}
