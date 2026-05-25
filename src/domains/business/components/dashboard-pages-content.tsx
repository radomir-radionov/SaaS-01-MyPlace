"use client";

import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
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
import {
  EXAMPLE_DEMO_PAGE,
  EXAMPLE_DEMO_PAGE_SLUG,
} from "@/domains/business/example-demo-page";
import type { MyBusinessRow } from "@/domains/business/schemas";
import {
  useActivateBusinessPage,
  useDeleteBusiness,
} from "@/domains/business/mutations";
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
  const [pageToDelete, setPageToDelete] = useState<MyBusinessRow | null>(null);
  const [deletingBusinessId, setDeletingBusinessId] = useState<number | null>(
    null,
  );
  const [activatingBusinessId, setActivatingBusinessId] = useState<
    number | null
  >(null);
  const deleteBusiness = useDeleteBusiness();
  const activatePage = useActivateBusinessPage();

  const canAccess = hasOwnerNavAccess(user);

  useEffect(() => {
    if (sessionLoading || workspaceLoading) return;
    if (!user || !canAccess) {
      router.replace("/");
    }
  }, [sessionLoading, workspaceLoading, user, canAccess, router]);

  const confirmDeletePage = useCallback(async () => {
    if (!pageToDelete) return;

    setDeletingBusinessId(pageToDelete.businessId);
    try {
      await deleteBusiness.mutateAsync(pageToDelete.businessId);
      await refetch();
      setPageToDelete(null);
    } catch {
      toast.error(tPages("deletePageError"));
    } finally {
      setDeletingBusinessId(null);
    }
  }, [deleteBusiness, pageToDelete, refetch, tPages]);

  const handleActivatePage = useCallback(
    async (page: MyBusinessRow) => {
      setActivatingBusinessId(page.businessId);
      try {
        await activatePage.mutateAsync(page.businessId);
        await refetch();
        toast.success(tPages("activatePageSuccess"));
      } catch {
        toast.error(tPages("activatePageError"));
      } finally {
        setActivatingBusinessId(null);
      }
    },
    [activatePage, refetch, tPages],
  );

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
            badge={
              demoClaimedByOther
                ? tPages("exampleTakenBadge")
                : tPages("exampleBadge")
            }
            isExample
            editHref={`/pages/${EXAMPLE_DEMO_PAGE.slug}`}
            editLabel={tPages("editExample")}
            viewHref={`/business/${EXAMPLE_DEMO_PAGE.slug}`}
            viewLabel={tPages("viewExample")}
          />
        ) : null}
        {ownedBusinesses.map((page) => (
          <DashboardPageGridCard
            key={page.businessId}
            name={page.name}
            slug={page.slug}
            badge={
              page.pageActive
                ? tPages("activeBadge")
                : tPages("inactiveBadge")
            }
            badgeVariant={page.pageActive ? "success" : "secondary"}
            description={
              page.pageActive ? undefined : tPages("inactiveDescription")
            }
            isInactive={!page.pageActive}
            editHref={`/pages/${page.slug}`}
            editLabel={tPages("editPage")}
            viewHref={`/business/${page.slug}`}
            viewLabel={tPages("viewLivePage")}
            activateLabel={
              activatingBusinessId === page.businessId
                ? tPages("activatingPage")
                : tPages("activatePage")
            }
            onActivate={() => void handleActivatePage(page)}
            isActivating={activatingBusinessId === page.businessId}
            deleteLabel={
              deletingBusinessId === page.businessId
                ? tPages("deletingPage")
                : tPages("deletePage")
            }
            onDelete={() => setPageToDelete(page)}
            isDeleting={deletingBusinessId === page.businessId}
          />
        ))}
        <DashboardPageCreateCard
          ariaLabel={t("layout.createPage")}
          disabled={!canCreateBusiness}
          onClick={handleCreateClick}
        />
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
        open={pageToDelete != null}
        pageName={pageToDelete?.name ?? null}
        isDeleting={deletingBusinessId != null}
        onOpenChange={(open) => {
          if (!open) setPageToDelete(null);
        }}
        onConfirm={() => void confirmDeletePage()}
      />
    </div>
  );
}
