"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { hasOwnerNavAccess } from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { DashboardCreatePageDialog } from "@/domains/business/components/dashboard-create-page-dialog";
import { DashboardDeletePageDialog } from "@/domains/business/components/dashboard-delete-page-dialog";
import {
  DashboardPageCreateCard,
  DashboardPageGridCard,
} from "@/domains/business/components/dashboard-page-grid-card";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";
import { useDeleteBusiness } from "@/domains/business/mutations";
import {
  EXAMPLE_DEMO_PAGE,
  EXAMPLE_DEMO_PAGE_SLUG,
} from "@/domains/business/example-demo-page";
import { useRouter } from "@/shared/i18n/navigation";

export function DashboardPagesContent() {
  const t = useTranslations("dashboard");
  const tPages = useTranslations("dashboard.pages");
  const tLimits = useTranslations("dashboard.limits");
  const router = useRouter();
  const { data: user, isLoading: sessionLoading } = useCurrentUser();
  const {
    ownedBusinesses,
    demoPageClaimStatus,
    isLoading: workspaceLoading,
    refetch,
    subscription,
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
  const demoClaimedByOther =
    showsExamplePage && demoPageClaimStatus === "taken";
  const canCreateBusiness = subscription?.canCreateBusiness ?? true;

  function handleCreateClick() {
    if (!canCreateBusiness) {
      toast.error(tLimits("businesses"), {
        action: {
          label: tLimits("upgradeCta"),
          onClick: () => router.push("/pricing"),
        },
      });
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
      </div>

      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {showsExamplePage ? (
          <DashboardPageGridCard
            name={EXAMPLE_DEMO_PAGE.name}
            slug={EXAMPLE_DEMO_PAGE.slug}
            subtitle={`${tPages("exampleCategory")} · ${EXAMPLE_DEMO_PAGE.slug}`}
            description={
              demoClaimedByOther
                ? tPages("exampleTakenDescription")
                : tPages("exampleDescription")
            }
            imageUrl={EXAMPLE_DEMO_PAGE.logo}
            isExample
            editHref={`/pages/${EXAMPLE_DEMO_PAGE.slug}`}
            editLabel={tPages("editExample")}
            viewHref={`/business/${EXAMPLE_DEMO_PAGE.slug}`}
            viewLabel={tPages("viewExample")}
          />
        ) : null}
        {ownedBusinesses.map((page) => {
          const isDemoPage = page.slug === EXAMPLE_DEMO_PAGE_SLUG;
          return (
          <DashboardPageGridCard
            key={page.businessId}
            name={page.name}
            slug={page.slug}
            badge={
              isDemoPage
                ? undefined
                : page.pageActive
                  ? tPages("activeBadge")
                  : tPages("inactiveBadge")
            }
            badgeVariant={
              isDemoPage ? undefined : page.pageActive ? "success" : "secondary"
            }
            editHref={`/pages/${page.slug}`}
            editLabel={tPages("editPage")}
            viewHref={`/business/${page.slug}`}
            viewLabel={tPages("viewLivePage")}
            onDelete={
              isDemoPage
                ? undefined
                : () =>
                    setDeleteTarget({
                      businessId: page.businessId,
                      name: page.name,
                    })
            }
            deleteLabel={isDemoPage ? undefined : tPages("deletePage")}
          />
          );
        })}
        {canCreateBusiness ? (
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
