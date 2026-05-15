"use client";

import { Loader2, Plus } from "lucide-react";
import { useEffect } from "react";
import { useTranslations } from "next-intl";

import { hasOwnerNavAccess } from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";
import { Card } from "@/shared/components/ui/card";
import { cn } from "@/shared/lib/utils";
import { useRouter } from "@/shared/i18n/navigation";

export function DashboardPagesContent() {
  const t = useTranslations("dashboard");
  const tPages = useTranslations("dashboard.pages");
  const router = useRouter();
  const { data: user, isLoading: sessionLoading } = useCurrentUser();
  const { ownedBusinesses, isLoading: workspaceLoading } =
    useDashboardWorkspace();

  const canAccess = hasOwnerNavAccess(user);

  useEffect(() => {
    if (sessionLoading || workspaceLoading) return;
    if (!user || !canAccess) {
      router.replace("/");
    }
  }, [sessionLoading, workspaceLoading, user, canAccess, router]);

  if (sessionLoading || workspaceLoading) {
    return (
      <p className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
        <Loader2 className="size-6 animate-spin" aria-hidden />
        <span>{t("loading")}</span>
      </p>
    );
  }

  if (!user || !canAccess) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold tracking-tight">
          {tPages("title")}
        </h1>
        <p className="mt-1 text-muted-foreground">{tPages("intro")}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {ownedBusinesses.map((page) => (
          <button
            key={page.businessId}
            type="button"
            className="text-left min-w-0"
            onClick={() => {
              console.log("[dashboard] select page", page);
            }}
          >
            <Card className="p-4 shadow-sm hover:bg-muted/50 transition-colors h-full min-h-[6rem]">
              <p className="font-medium truncate">{page.name}</p>
              <p className="mt-1 text-sm text-muted-foreground truncate">
                {page.slug}
              </p>
            </Card>
          </button>
        ))}
        <button
          type="button"
          className="min-w-0"
          aria-label={t("layout.createPage")}
          onClick={() => {
            console.log("[dashboard] create page");
          }}
        >
          <Card
            className={cn(
              "p-4 h-full min-h-[6rem] flex items-center justify-center",
              "border-dashed shadow-none hover:bg-muted/50 transition-colors",
            )}
          >
            <Plus className="size-8 text-muted-foreground" aria-hidden />
          </Card>
        </button>
      </div>
    </div>
  );
}
