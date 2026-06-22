"use client";

import { useTranslations } from "next-intl";
import { resolveUserRoleFromPublicUser } from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";
import { DataLoadError } from "@/shared/components/data-load-error";

export function DashboardOverviewRoleBanner() {
  const t = useTranslations("dashboard.workspace");
  const tOverview = useTranslations("dashboard.overview");
  const tRetry = useTranslations("errorPage");
  const { data: user } = useCurrentUser();
  const { isLoading, error, ownedBusinesses, refetch } = useDashboardWorkspace();
  const role = resolveUserRoleFromPublicUser(user);

  if (isLoading) return null;

  if (error) {
    return (
      <DataLoadError
        title={tOverview("workspaceLoadError")}
        retryLabel={tRetry("tryAgain")}
        onRetry={() => void refetch()}
        className="max-w-3xl"
      />
    );
  }

  if (role === "owner" && ownedBusinesses.length === 0) {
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

  return null;
}
