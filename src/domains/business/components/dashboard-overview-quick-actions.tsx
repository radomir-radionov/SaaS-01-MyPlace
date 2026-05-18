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
import { EXAMPLE_DEMO_PAGE_SLUG } from "@/domains/business/example-demo-page";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";

export function DashboardOverviewQuickActions() {
  const t = useTranslations("dashboard");
  const { canEditCatalog, firstOwnedBusiness } = useDashboardWorkspace();

  const editHref = firstOwnedBusiness
    ? `/pages/${firstOwnedBusiness.slug}`
    : `/pages/${EXAMPLE_DEMO_PAGE_SLUG}`;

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
          disabled={!canEditCatalog}
          title={
            canEditCatalog
              ? undefined
              : t("overview.actionEditDisabledHint")
          }
          asChild={canEditCatalog}
        >
          {canEditCatalog ? (
            <Link href={editHref}>{t("overview.actionEditPage")}</Link>
          ) : (
            <span>{t("overview.actionEditPage")}</span>
          )}
        </Button>
        <Button variant="default" className="justify-start" asChild>
          <Link href="/settings">{t("overview.actionSettings")}</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
