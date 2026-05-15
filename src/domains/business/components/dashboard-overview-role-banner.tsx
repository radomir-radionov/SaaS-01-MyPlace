"use client";

import { useTranslations } from "next-intl";
import { resolveUserRoleFromPublicUser } from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";

export function DashboardOverviewRoleBanner() {
  const t = useTranslations("dashboard.workspace");
  const { data: user } = useCurrentUser();
  const { isLoading, error, ownedBusinesses } = useDashboardWorkspace();
  const role = resolveUserRoleFromPublicUser(user);

  if (isLoading || error) return null;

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
