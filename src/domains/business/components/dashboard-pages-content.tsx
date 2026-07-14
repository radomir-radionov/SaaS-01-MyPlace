"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { hasOwnerNavAccess } from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { DashboardCreatePageDialog } from "@/domains/business/components/dashboard-create-page-dialog";
import { DashboardDeletePageDialog } from "@/domains/business/components/dashboard-delete-page-dialog";
import {
  DASHBOARD_PAGES_GRID_CLASS,
  DashboardPageCreateCard,
  DashboardPageGridCard,
} from "@/domains/business/components/dashboard-page-grid-card";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";
import { useDeleteBusiness } from "@/domains/business/mutations";
import {
  EXAMPLE_DEMO_PAGES,
} from "@/domains/business/demo-pages";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { useRouter } from "@/shared/i18n/navigation";

export function DashboardPagesContent() {
  const t = useTranslations("dashboard");
  const tPages = useTranslations("dashboard.pages");
  const router = useRouter();
  const { data: user, isLoading: sessionLoading } = useCurrentUser();
  const {
    ownedBusinesses,
    isLoading: workspaceLoading,
    refetch,
    pageLimits,
  } = useDashboardWorkspace();
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    businessId: number;
    name: string;
  } | null>(null);
  const deleteBusiness = useDeleteBusiness();

  const canAccess = hasOwnerNavAccess(user);

  useEffect(() => {
    if (sessionLoading || workspaceLoading) return;
    if (!user || !canAccess) {
      router.replace("/");
    }
  }, [sessionLoading, workspaceLoading, user, canAccess, router]);

  if (sessionLoading || workspaceLoading) {
    return (
      <section aria-busy="true" className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className={DASHBOARD_PAGES_GRID_CLASS}>
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="rounded-xl border p-4">
              <Skeleton className="mb-4 h-28 w-full rounded-lg" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="mt-2 h-4 w-1/2" />
              <div className="mt-5 flex gap-2">
                <Skeleton className="h-9 w-20 rounded-md" />
                <Skeleton className="h-9 w-20 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!user || !canAccess) {
    return null;
  }

  function handleCreateClick() {
    if (!pageLimits.canCreateBusiness) {
      toast.error(t("limits.businesses", { limit: pageLimits.maxBusinesses }));
      return;
    }
    setCreateOpen(true);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteBusiness.mutateAsync(deleteTarget.businessId);
      setDeleteTarget(null);
      await refetch();
      toast.success(tPages("deletePageSuccess"));
    } catch {
      toast.error(tPages("deletePageError"));
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-heading font-bold tracking-tight">
          {tPages("title")}
        </h1>
        <p className="text-muted-foreground">{tPages("intro")}</p>
        {ownedBusinesses.length === 0 ? (
          <p className="text-sm text-muted-foreground">{tPages("noPagesYet")}</p>
        ) : null}
      </div>

      <div className={DASHBOARD_PAGES_GRID_CLASS}>
        {EXAMPLE_DEMO_PAGES.map((demo) => (
          <DashboardPageGridCard
            key={demo.slug}
            name={demo.name}
            slug={demo.slug}
            subtitle={`${demo.category} · ${demo.slug}`}
            description={tPages("exampleDescription")}
            imageUrl={demo.logo}
            isExample
            editHref={`/pages/${demo.slug}`}
            editLabel={tPages("editExample")}
            viewHref={`/business/${demo.slug}`}
            viewLabel={tPages("viewExample")}
          />
        ))}
        {ownedBusinesses.map((page) => (
          <DashboardPageGridCard
            key={page.businessId}
            name={page.name}
            slug={page.slug}
            badge={
              page.pageActive ? tPages("activeBadge") : tPages("inactiveBadge")
            }
            badgeVariant={page.pageActive ? "success" : "secondary"}
            editHref={`/pages/${page.slug}`}
            editLabel={tPages("editPage")}
            viewHref={`/business/${page.slug}`}
            viewLabel={tPages("viewLivePage")}
            onDelete={() =>
              setDeleteTarget({
                businessId: page.businessId,
                name: page.name,
              })
            }
            deleteLabel={tPages("deletePage")}
          />
        ))}
        {pageLimits.canCreateBusiness ? (
          <DashboardPageCreateCard
            ariaLabel={t("layout.createPage")}
            onClick={handleCreateClick}
          />
        ) : null}
      </div>

      <DashboardCreatePageDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={async (slug) => {
          await refetch();
          router.push(`/pages/${slug}`);
        }}
      />

      <DashboardDeletePageDialog
        open={deleteTarget != null}
        pageName={deleteTarget?.name ?? null}
        isDeleting={deleteBusiness.isPending}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
