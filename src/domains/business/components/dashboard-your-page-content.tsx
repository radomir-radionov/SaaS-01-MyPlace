"use client";

import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/shared/i18n/navigation";

import { hasOwnerNavAccess } from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { BusinessPublicPageContent } from "@/domains/business/components/business-public-page-content";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";

const FALLBACK_PUBLIC_BUSINESS_SLUG = "demo-cafe";

export function DashboardYourPageContent() {
  const t = useTranslations("dashboard");
  const router = useRouter();
  const { data: user, isLoading: sessionLoading } = useCurrentUser();
  const { ownedBusinesses, firstOwnedBusiness, isLoading: workspaceLoading } =
    useDashboardWorkspace();

  const canAccessMyPage = hasOwnerNavAccess(user);

  useEffect(() => {
    if (sessionLoading || workspaceLoading) return;
    if (!user || !canAccessMyPage) {
      router.replace("/");
    }
  }, [sessionLoading, workspaceLoading, user, canAccessMyPage, router]);

  if (sessionLoading || workspaceLoading) {
    return (
      <p className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
        <Loader2 className="size-6 animate-spin" aria-hidden />
        <span>{t("loading")}</span>
      </p>
    );
  }

  if (!user || !canAccessMyPage) {
    return null;
  }

  const slug =
    firstOwnedBusiness?.slug ??
    ownedBusinesses[0]?.slug ??
    FALLBACK_PUBLIC_BUSINESS_SLUG;

  return <BusinessPublicPageContent slug={slug} embedded />;
}
