"use client";

import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { useTranslations } from "next-intl";

import { canAccessOwnerOverview } from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { DashboardOverviewContent } from "@/domains/business/components/dashboard-overview-content";
import { useRouter } from "@/shared/i18n/navigation";

export function DashboardOverviewPageClient() {
  const t = useTranslations("dashboard");
  const router = useRouter();
  const { data: user, isLoading: sessionLoading } = useCurrentUser();
  const canAccess = canAccessOwnerOverview(user);

  useEffect(() => {
    if (sessionLoading) return;
    if (!canAccess) {
      router.replace("/pricing");
    }
  }, [sessionLoading, canAccess, router]);

  if (sessionLoading || !canAccess) {
    return (
      <p className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
        <Loader2 className="size-6 animate-spin" aria-hidden />
        <span>{t("loading")}</span>
      </p>
    );
  }

  return <DashboardOverviewContent />;
}
