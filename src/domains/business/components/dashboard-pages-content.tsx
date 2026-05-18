"use client";

import { ExternalLink, Loader2, Plus } from "lucide-react";
import { useEffect } from "react";
import { useTranslations } from "next-intl";

import { hasOwnerNavAccess } from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";
import {
  EXAMPLE_DEMO_PAGE,
  EXAMPLE_DEMO_PAGE_SLUG,
} from "@/domains/business/example-demo-page";
import { Badge } from "@/shared/components/ui/badge";
import { Card } from "@/shared/components/ui/card";
import { cn } from "@/shared/lib/utils";
import { Link, useRouter } from "@/shared/i18n/navigation";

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

  const showsExamplePage = !ownedBusinesses.some(
    (page) => page.slug === EXAMPLE_DEMO_PAGE_SLUG,
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold tracking-tight">
          {tPages("title")}
        </h1>
        <p className="mt-1 text-muted-foreground">{tPages("intro")}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {showsExamplePage ? (
          <Link
            href={`/business/${EXAMPLE_DEMO_PAGE.slug}`}
            className="min-w-0 text-left"
          >
            <Card className="flex h-full min-h-[8.5rem] flex-col gap-3 p-4 shadow-sm transition-colors hover:bg-muted/50">
              <div className="flex items-start justify-between gap-2">
                <img
                  src={EXAMPLE_DEMO_PAGE.logo}
                  alt={EXAMPLE_DEMO_PAGE.name}
                  className="size-10 shrink-0 rounded-full object-cover"
                />
                <Badge variant="secondary" className="shrink-0">
                  {tPages("exampleBadge")}
                </Badge>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{EXAMPLE_DEMO_PAGE.name}</p>
                <p className="mt-0.5 truncate text-sm text-muted-foreground">
                  {tPages("exampleCategory")} · {EXAMPLE_DEMO_PAGE.slug}
                </p>
                <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                  {tPages("exampleDescription")}
                </p>
              </div>
              <p className="flex items-center gap-1 text-xs font-medium text-primary">
                {tPages("viewExample")}
                <ExternalLink className="size-3.5" aria-hidden />
              </p>
            </Card>
          </Link>
        ) : null}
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
