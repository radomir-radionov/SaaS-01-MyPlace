"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, ExternalLink, Info } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { getOwnerLimitCodeFromError } from "@/domains/auth/owner-limit-error";
import { hasOwnerNavAccess } from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { BusinessPublicPageContent } from "@/domains/business/components/business-public-page-content";
import { EXAMPLE_DEMO_PAGE_SLUG } from "@/domains/business/example-demo-page";
import {
  useActivateBusinessPage,
  useClaimDemoBusiness,
} from "@/domains/business/mutations";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";
import { useBusinessBySlug } from "@/domains/business/queries";
import type { BusinessPublic, Product, Service } from "@/domains/business/schemas";
import { Button } from "@/shared/components/ui/button";
import { ScrollToTopButton } from "@/shared/components/scroll-to-top-button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Link, useRouter } from "@/shared/i18n/navigation";

type DashboardPageWorkspaceContentProps = Readonly<{
  slug: string;
  initialBusiness?: BusinessPublic;
  initialServices?: Service[];
  initialProducts?: Product[];
}>;

const PREVIEW_BANNER_VISIBLE_MS = 10_000;
const PREVIEW_NOTICE_TOAST_MS = 5_000;

export function DashboardPageWorkspaceContent({
  slug,
  initialBusiness,
  initialServices,
  initialProducts,
}: DashboardPageWorkspaceContentProps) {
  const t = useTranslations("dashboard");
  const tPages = useTranslations("dashboard.pages");
  const tWs = useTranslations("dashboard.pages.workspace");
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
  const { data: business, isLoading, error } = useBusinessBySlug(slug, {
    initialData: initialBusiness,
  });
  const claimDemo = useClaimDemoBusiness(slug);
  const activatePage = useActivateBusinessPage();
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const [previewBannerExpanded, setPreviewBannerExpanded] = useState(false);
  const [previewBannerSession, setPreviewBannerSession] = useState<string | null>(
    null,
  );

  const canAccess = hasOwnerNavAccess(user);
  const ownedPage = ownedBusinesses.find((b) => b.slug === slug);
  const ownsPage = ownedPage != null;
  const isDemoSlug = slug === EXAMPLE_DEMO_PAGE_SLUG;
  const pageIsInactive =
    ownedPage != null && !ownedPage.pageActive && !isDemoSlug;
  const isDemoPreview =
    isDemoSlug && !ownsPage && demoPageClaimStatus === "taken";
  const demoPreviewSession = isDemoPreview ? slug : null;
  if (demoPreviewSession !== previewBannerSession) {
    setPreviewBannerSession(demoPreviewSession);
    setPreviewBannerExpanded(demoPreviewSession != null);
  }
  const canClaimDemo = subscription?.canCreateBusiness ?? true;

  useEffect(() => {
    if (!isDemoPreview) return;
    const timer = window.setTimeout(
      () => setPreviewBannerExpanded(false),
      PREVIEW_BANNER_VISIBLE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [isDemoPreview, slug]);

  useEffect(() => {
    if (sessionLoading || workspaceLoading) return;
    if (!user || !canAccess) {
      router.replace("/");
    }
  }, [sessionLoading, workspaceLoading, user, canAccess, router]);

  function handleCopyLink() {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/business/${slug}`;
    void navigator.clipboard.writeText(url).then(
      () => toast.success(tWs("linkCopied")),
      () => toast.error(tWs("copyFailed")),
    );
  }

  function handlePreviewNoticeClick() {
    toast.info(tWs("previewModeBanner"), {
      duration: PREVIEW_NOTICE_TOAST_MS,
      classNames: {
        icon: "!size-7 !justify-center !mr-2.5",
      },
      icon: (
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-amber-300 bg-amber-50 text-amber-600 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-400">
          <Info className="size-5" aria-hidden />
        </span>
      ),
    });
  }

  if (sessionLoading || workspaceLoading || isLoading) {
    return (
      <section aria-busy="true" className="flex min-h-0 flex-1 flex-col gap-2 pt-2">
        <div className="sticky top-16 z-20 -mx-3 flex min-h-14 items-center justify-between gap-2 border-b px-3 sm:min-h-16 md:top-0 md:-mx-5 md:px-5">
          <div className="space-y-2">
            <Skeleton className="h-7 w-44" />
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="flex gap-1.5 sm:gap-2">
            <Skeleton className="size-8 rounded-full sm:h-8 sm:w-24" />
            <Skeleton className="size-8 rounded-full sm:h-8 sm:w-32" />
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden rounded-lg border bg-muted/20 p-4 sm:p-6">
          <div className="space-y-6">
            <Skeleton className="h-44 w-full rounded-xl" />
            <Skeleton className="h-56 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        </div>
      </section>
    );
  }

  if (!user || !canAccess) {
    return null;
  }

  if (error || !business) {
    return (
      <div className="space-y-4 py-12 text-center">
        <p className="text-muted-foreground">{tWs("notFound")}</p>
        <Button variant="outline" asChild>
          <Link href="/pages">{tWs("backToPages")}</Link>
        </Button>
      </div>
    );
  }

  async function handleClaimDemo() {
    if (!canClaimDemo) {
      toast.error(tLimits("businesses"), {
        action: {
          label: tLimits("upgradeCta"),
          onClick: () => router.push("/pricing"),
        },
      });
      return;
    }

    try {
      await claimDemo.mutateAsync();
      await refetch();
      toast.success(tWs("claimDemoSuccess"));
    } catch (err) {
      const limitCode = getOwnerLimitCodeFromError(err);
      if (limitCode === "OWNER_LIMIT_BUSINESSES") {
        toast.error(tLimits("businesses"), {
          action: {
            label: tLimits("upgradeCta"),
            onClick: () => router.push("/pricing"),
          },
        });
        return;
      }
      const message = err instanceof Error ? err.message : "";
      if (message.includes("already_owned") || message.includes("409")) {
        toast.error(tWs("claimDemoTaken"));
      } else {
        toast.error(tWs("claimDemoError"));
      }
    }
  }

  if (!ownsPage && !isDemoPreview) {
    if (isDemoSlug) {
      return (
        <div className="mx-auto max-w-md space-y-6 py-12 text-center">
          <div className="space-y-2">
            <h1 className="text-xl font-heading font-bold">{tWs("claimDemoTitle")}</h1>
            <p className="text-sm text-muted-foreground">
              {tWs("claimDemoDescription")}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button
              type="button"
              onClick={() => void handleClaimDemo()}
              disabled={claimDemo.isPending || !canClaimDemo}
            >
              {claimDemo.isPending ? tWs("claimDemoPending") : tWs("claimDemoAction")}
            </Button>
            <Button variant="outline" asChild>
              <Link href="/pages">{tWs("backToPages")}</Link>
            </Button>
          </div>
        </div>
      );
    }
    return (
      <div className="space-y-4 py-12 text-center">
        <p className="text-muted-foreground">{tWs("notAuthorized")}</p>
        <Button variant="outline" asChild>
          <Link href="/pages">{tWs("backToPages")}</Link>
        </Button>
      </div>
    );
  }

  const publicHref = `/business/${slug}`;

  async function handleActivatePage() {
    if (!ownedPage) return;
    try {
      await activatePage.mutateAsync(ownedPage.businessId);
      await refetch();
      toast.success(tPages("activatePageSuccess"));
    } catch {
      toast.error(tPages("activatePageError"));
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 pt-2">
      {pageIsInactive ? (
        <div
          role="status"
          className="flex shrink-0 flex-col gap-3 rounded-lg border border-amber-200/80 bg-amber-50 px-3 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <p>{tWs("inactivePageBanner")}</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="shrink-0 border-amber-300/80 bg-white/80 hover:bg-white"
            onClick={() => void handleActivatePage()}
            disabled={activatePage.isPending}
          >
            {activatePage.isPending
              ? tPages("activatingPage")
              : tWs("inactivePageActivate")}
          </Button>
        </div>
      ) : null}
      {isDemoPreview && previewBannerExpanded ? (
        <p
          role="status"
          className="shrink-0 rounded-lg border border-amber-200/80 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100"
        >
          {tWs("previewModeBanner")}
        </p>
      ) : null}
      <header className="sticky top-16 z-20 -mx-3 flex min-h-14 shrink-0 items-center justify-between gap-2 border-b px-3 sm:min-h-16 md:top-0 md:-mx-5 md:px-5">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-heading font-bold tracking-tight">
            {business.name}
          </h1>
          <p className="truncate text-sm text-muted-foreground">@{slug}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {isDemoPreview && !previewBannerExpanded ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="size-8 shrink-0 border-amber-300 bg-amber-50 p-0 !text-amber-600 shadow-sm hover:border-amber-400 hover:bg-amber-100 hover:!text-amber-700 [&_svg]:!text-amber-600 hover:[&_svg]:!text-amber-700 dark:border-amber-700/60 dark:bg-amber-950/50 dark:!text-amber-400 dark:hover:border-amber-600/70 dark:hover:bg-amber-950/70 dark:hover:!text-amber-300 dark:[&_svg]:!text-amber-400 dark:hover:[&_svg]:!text-amber-300"
              onClick={handlePreviewNoticeClick}
              aria-label={tWs("previewModeBanner")}
              title={tWs("previewModeBanner")}
            >
              <Info className="size-4" aria-hidden />
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="size-8 shrink-0 p-0 sm:h-8 sm:w-auto sm:px-3"
            onClick={handleCopyLink}
            aria-label={tWs("copyLink")}
            title={tWs("copyLink")}
          >
            <Copy className="size-3.5 sm:mr-1" aria-hidden />
            <span className="hidden sm:inline">{tWs("copyLink")}</span>
          </Button>
          <Button
            variant="default"
            size="sm"
            asChild
            className="size-8 shrink-0 p-0 sm:h-8 sm:w-auto sm:px-3"
          >
            <Link
              href={publicHref}
              target="_blank"
              rel="noopener noreferrer"
              className="cursor-pointer"
              aria-label={tWs("viewLivePage")}
              title={tWs("viewLivePage")}
            >
              <span className="hidden sm:inline">{tWs("viewLivePage")}</span>
              <ExternalLink className="size-3.5 sm:ml-1" aria-hidden />
            </Link>
          </Button>
        </div>
      </header>

      <div
        ref={previewScrollRef}
        className="relative min-h-0 flex-1 overflow-y-auto rounded-lg border bg-muted/20"
      >
        <BusinessPublicPageContent
          slug={slug}
          embedded
          editable={!pageIsInactive}
          previewOnly={isDemoPreview || pageIsInactive}
          initialBusiness={initialBusiness}
          initialServices={initialServices}
          initialProducts={initialProducts}
        />
        <ScrollToTopButton
          ariaLabel={tWs("scrollToTop")}
          scrollContainerRef={previewScrollRef}
          mountKey={business.id}
        />
      </div>
    </div>
  );
}
