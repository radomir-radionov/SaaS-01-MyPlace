"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";

export function DashboardOverviewQuickActions() {
  const t = useTranslations("dashboard");
  const { canEditCatalogSomewhere } = useDashboardWorkspace();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("overview.quickActionsTitle")}</CardTitle>
        <CardDescription>{t("overview.actionsHint")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Button
          variant="outline"
          className="justify-start"
          disabled={!canEditCatalogSomewhere}
          title={
            canEditCatalogSomewhere
              ? undefined
              : t("overview.actionEditDisabledHint")
          }
        >
          {t("overview.actionPlaceholder")}
        </Button>
        <Button variant="default" className="justify-start" asChild>
          <Link href="/dashboard/settings">{t("overview.actionSettings")}</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
