"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/shared/i18n/navigation";

import { hasOwnerNavAccess } from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { BusinessPublicPageContent } from "@/domains/business/components/business-public-page-content";
import { BusinessPublicPageSkeleton } from "@/domains/business/components/business-public-page-skeleton";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";
import { Button } from "@/shared/components/ui/button";

export function DashboardYourPageContent() {
  const t = useTranslations("dashboard.pages");
  const tLayout = useTranslations("dashboard.layout");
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
    return <BusinessPublicPageSkeleton showChrome={false} />;
  }

  if (!user || !canAccessMyPage) {
    return null;
  }

  if (ownedBusinesses.length === 0) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="max-w-md text-sm text-muted-foreground">{t("noPagesYet")}</p>
        <Button asChild>
          <Link href="/pages">{tLayout("createPage")}</Link>
        </Button>
      </div>
    );
  }

  const slug = firstOwnedBusiness?.slug ?? ownedBusinesses[0]!.slug;

  return <BusinessPublicPageContent slug={slug} embedded />;
}
