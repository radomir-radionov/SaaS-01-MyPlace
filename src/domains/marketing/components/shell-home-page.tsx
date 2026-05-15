"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { isBrowseShellUser } from "@/domains/auth/user-role";
import { DashboardOverviewContent } from "@/domains/business/components/dashboard-overview-content";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { HomeCatalogSearchContent } from "@/domains/marketing/components/home-catalog-search-content";

export function ShellHomePage() {
  const t = useTranslations("dashboard");
  const { data: user, isLoading: sessionLoading } = useCurrentUser();
  const { ownedBusinesses, isLoading: workspaceLoading } =
    useDashboardWorkspace();

  const workspaceReady = user == null || !workspaceLoading;

  if (sessionLoading || !workspaceReady) {
    return (
      <p className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
        <Loader2 className="size-6 animate-spin" aria-hidden />
        <span>{t("loading")}</span>
      </p>
    );
  }

  if (isBrowseShellUser(user, ownedBusinesses.length)) {
    return <HomeCatalogSearchContent />;
  }

  return <DashboardOverviewContent />;
}
