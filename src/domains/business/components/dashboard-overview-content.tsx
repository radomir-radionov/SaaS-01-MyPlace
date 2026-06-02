"use client";

import {useTranslations} from "next-intl";
import { Badge } from "@/shared/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {DashboardOverviewRoleBanner} from "@/domains/business/components/dashboard-overview-role-banner";

export function DashboardOverviewContent() {
  const t = useTranslations("dashboard");

  return (
    <div className="w-full space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">{t("title")}</h1>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
          <Badge variant="secondary" className="w-fit shrink-0">
            {t("overview.comingSoonBadge")}
          </Badge>
          <p className="text-sm text-muted-foreground">{t("overview.comingSoonIntro")}</p>
        </div>
        <div className="mt-4">
          <DashboardOverviewRoleBanner />
        </div>
      </div>

      <Card className="border-dashed">
        <CardHeader>
          <CardTitle>{t("overview.comingSoonTitle")}</CardTitle>
          <CardDescription>{t("overview.comingSoonDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{t("overview.comingSoonHint")}</p>
        </CardContent>
      </Card>
    </div>
  );
}
