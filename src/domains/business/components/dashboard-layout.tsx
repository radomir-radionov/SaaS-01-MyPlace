"use client";

import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { Link, usePathname, useRouter } from "@/shared/i18n/navigation";
import {
  canAccessMessages,
  canAccessOwnerOverview,
  canAddToFavorites,
  canAddToRequest,
  canFollowBusiness,
  hasOwnerNavAccess,
  isBrowseShellUser,
} from "@/domains/auth/user-role";
import {
  countUnreadConversations,
  CONVERSATIONS_POLL_ACTIVE_MS,
  CONVERSATIONS_POLL_IDLE_MS,
  useConversations,
} from "@/domains/chat/queries";
import { AccountBannedBanner } from "@/domains/auth/components/account-banned-banner";
import { useGuestConsumerSavedStateCleanup } from "@/domains/auth/hooks/use-guest-consumer-saved-state-cleanup";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { Button } from "@/shared/components/ui/button";
import {
  DashboardEducationDialog,
  EDUCATION_NAV_HREF,
} from "@/domains/business/components/dashboard-education-dialog";
import { DashboardSidebarAuth } from "@/domains/business/components/dashboard-sidebar-auth";
import {
  DashboardSidebarHoverLabel,
  dashboardSidebarIconRailClassName,
  dashboardSidebarItemShellClassName,
  dashboardSidebarNavLabelClassName,
} from "@/domains/business/components/dashboard-sidebar-hover-label";
import { DashboardWorkspaceProvider } from "@/domains/business/components/dashboard-workspace-context";
import { SiteLegalFooter } from "@/domains/marketing/components/site-legal-footer";
import { HomeMobileChromeProvider } from "@/domains/marketing/components/home-mobile-chrome-context";
import { ShellMobileHeaderBrandMenu } from "@/shared/components/shell-mobile-header";
import { AppLogo } from "@/shared/components/app-logo";
import { isProtectedPath } from "@/shared/i18n/auth-paths";
import { useHasHydrated } from "@/shared/lib/use-has-hydrated";
import { cn } from "@/shared/lib/utils";
import { useTranslations } from "next-intl";
import {
  ClipboardList,
  Coins,
  GraduationCap,
  Home,
  Info,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelRightOpen,
  Settings,
  Files,
  Heart,
  User,
  UserPlus,
} from "lucide-react";
import { useBusinessFollows } from "@/domains/business/hooks/use-business-follows";
import { useClientFavorites } from "@/domains/business/hooks/use-client-favorites";
import { useConsumerSavedShellSnapshot } from "@/domains/business/components/consumer-saved-shell-provider";
import { usePruneStaleFollows } from "@/domains/business/hooks/use-prune-stale-follows";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/shared/components/ui/sheet";

const SIDEBAR_STORAGE_KEY = "dashboard-sidebar-collapsed";

function readInitialSidebarCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function persistSidebarCollapsed(collapsed: boolean) {
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
  } catch {
    // ignore storage errors
  }
}

const dashboardNavButtonClass = (isActive: boolean, extra?: string) =>
  cn(
    "dashboard-nav-link",
    extra,
    isActive ? "dashboard-nav-active" : "dashboard-nav-idle",
  );

const sidebarUnreadBadgeClassName =
  "bg-gradient-to-r from-[hsl(var(--logo-from))] to-[hsl(var(--logo-to))] text-white";

const sidebarUnreadDotClassName = "bg-[hsl(var(--logo-from))]";

type DashboardNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badgeCount?: number;
  /** Unread messages — shown as +N beside the main count. */
  badgeIncrement?: number;
  badgeAttention?: boolean;
};

function formatNavBadgeCount(count: number): string {
  if (count > 99) return "+99";
  return String(count);
}

function formatNavBadgeIncrement(count: number): string {
  if (count > 99) return "+99";
  return `+${count}`;
}

type DashboardNavSection = {
  id: "activity" | "workspace" | "monetization" | "account";
  label: string;
  items: DashboardNavItem[];
};

function isSellerOnlyPath(pathname: string): boolean {
  return (
    pathname === "/your-page" ||
    pathname === "/pages" ||
    pathname.startsWith("/pages/")
  );
}

/** `/pages/[slug]` editor — sticky toolbar + preview scroll. */
function isPageEditorWorkspace(pathname: string): boolean {
  return pathname.startsWith("/pages/") && pathname.length > "/pages/".length;
}

function isRequestsWorkspace(pathname: string): boolean {
  return pathname === "/requests";
}

function isConsumerBrowsePath(pathname: string): boolean {
  return pathname === "/following" || pathname === "/favorites";
}

function isFullHeightWorkspace(pathname: string): boolean {
  return isPageEditorWorkspace(pathname) || isRequestsWorkspace(pathname);
}

function isDashboardNavActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (href !== "/" && pathname.startsWith(`${href}/`)) return true;
  return false;
}

function navBadgeCount(count: number, showCount: boolean): number | undefined {
  if (!showCount || count <= 0) return undefined;
  return count;
}

function compactNavSections(
  sections: readonly DashboardNavSection[],
): DashboardNavSection[] {
  return sections.filter((section) => section.items.length > 0);
}

function browseShellNavSections(
  t: ReturnType<typeof useTranslations<"dashboard">>,
  tCommon: ReturnType<typeof useTranslations<"common">>,
  options: Readonly<{
    showProfile: boolean;
    showPages: boolean;
    showOverview: boolean;
    showMonetization: boolean;
    showFollowingNav: boolean;
    showFavoritesNav: boolean;
    showRequestsNav: boolean;
    showEducationNav: boolean;
    showNavCounts: boolean;
    followCount: number;
    favoritesCount: number;
    unreadMessagesCount: number;
  }>,
): DashboardNavSection[] {
  const items: DashboardNavItem[] = [
    { href: "/", label: tCommon("nav.home"), icon: Home },
  ];

  if (options.showFollowingNav) {
    items.push({
      href: "/following",
      label: t("layout.following"),
      icon: UserPlus,
      badgeCount: navBadgeCount(options.followCount, options.showNavCounts),
    });
  }

  if (options.showFavoritesNav) {
    items.push({
      href: "/favorites",
      label: t("layout.favorites"),
      icon: Heart,
      badgeCount: navBadgeCount(options.favoritesCount, options.showNavCounts),
    });
  }

  if (options.showRequestsNav) {
    // Only unread chats — not the saved-request item count (that looked like a
    // notification while /requests was active).
    const unreadMessagesCount = navBadgeCount(
      options.unreadMessagesCount,
      options.showNavCounts,
    );
    items.push({
      href: "/requests",
      label: t("layout.requests"),
      icon: ClipboardList,
      badgeCount: unreadMessagesCount,
      badgeAttention: unreadMessagesCount != null,
    });
  }

  if (options.showPages) {
    items.push({
      href: "/pages",
      label: t("layout.pages"),
      icon: Files,
    });
  }

  if (options.showOverview) {
    items.push({
      href: "/overview",
      label: t("layout.overview"),
      icon: LayoutDashboard,
    });
  }

  if (options.showMonetization) {
    items.push({
      href: "/monetization",
      label: t("layout.navSections.monetization"),
      icon: Coins,
    });
  }

  // Signed-in account links live in the sidebar user menu (same as client).
  if (!options.showProfile) {
    items.push(
      {
        href: "/settings",
        label: t("layout.settings"),
        icon: Settings,
      },
      { href: "/about", label: tCommon("nav.about"), icon: Info },
    );
    if (options.showEducationNav) {
      items.push({
        href: EDUCATION_NAV_HREF,
        label: t("layout.education"),
        icon: GraduationCap,
      });
    }
  }

  return compactNavSections([
    {
      id: "activity",
      label: "",
      items,
    },
  ]);
}

const sidebarNavLabelClass = (collapsed: boolean) =>
  dashboardSidebarNavLabelClassName(collapsed);

function DashboardNavItem({
  item,
  isActive,
  collapsed,
  onNavigate,
  onEducationClick,
}: Readonly<{
  item: DashboardNavItem;
  isActive: boolean;
  collapsed?: boolean;
  onNavigate?: () => void;
  onEducationClick?: () => void;
}>) {
  const Icon = item.icon;
  const isEducationItem = item.href === EDUCATION_NAV_HREF;
  const collapsedLabel = (() => {
    const parts: string[] = [];
    if (item.badgeCount != null) {
      parts.push(String(item.badgeCount));
    }
    if (item.badgeIncrement != null) {
      parts.push(formatNavBadgeIncrement(item.badgeIncrement));
    }
    if (parts.length === 0) return item.label;
    return `${item.label} (${parts.join(" ")})`;
  })();
  const showCollapsedDot =
    collapsed && (item.badgeCount != null || item.badgeIncrement != null);
  const showExpandedBadges =
    !collapsed && (item.badgeCount != null || item.badgeIncrement != null);

  function handleEducationClick() {
    onEducationClick?.();
    onNavigate?.();
  }

  const navButtonClassName = dashboardNavButtonClass(
    isActive,
    "h-9 w-full min-w-0 justify-start gap-0 overflow-hidden px-0",
  );

  const navIcon = (
    <span className={cn(dashboardSidebarIconRailClassName(), "relative")}>
      <Icon
        className="size-5 transition-all duration-200 ease-out"
        strokeWidth={isActive ? 2.5 : 1.75}
        aria-hidden
      />
      {showCollapsedDot ? (
        <span
          className={cn(
            "absolute -right-0.5 -top-0.5 size-2 rounded-full ring-2 ring-card",
            item.badgeAttention
              ? sidebarUnreadDotClassName
              : "bg-[hsl(var(--logo-from))]",
          )}
          aria-hidden
        />
      ) : null}
    </span>
  );

  const navLabel = (
    <span
      className={cn(
        sidebarNavLabelClass(collapsed ?? false),
        "transition-colors duration-200 ease-out",
        isActive ? "font-semibold" : "font-normal",
      )}
    >
      {item.label}
    </span>
  );

  const navBadges =
    showExpandedBadges ? (
      <span className="inline-flex shrink-0 items-center gap-1">
        {item.badgeCount != null ? (
          <span
            className={cn(
              "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold tabular-nums",
              item.badgeAttention
                ? sidebarUnreadBadgeClassName
                : "bg-muted text-muted-foreground",
            )}
            aria-hidden
          >
            {formatNavBadgeCount(item.badgeCount)}
          </span>
        ) : null}
        {item.badgeIncrement != null ? (
          <span
            className={cn(
              "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold tabular-nums",
              sidebarUnreadBadgeClassName,
            )}
            aria-hidden
          >
            {formatNavBadgeIncrement(item.badgeIncrement)}
          </span>
        ) : null}
      </span>
    ) : null;

  return (
    <div className={dashboardSidebarItemShellClassName()}>
      {isEducationItem ? (
        <Button
          type="button"
          variant="ghost"
          className={navButtonClassName}
          aria-label={collapsed ? collapsedLabel : undefined}
          onClick={handleEducationClick}
          data-cy="nav-link"
          data-nav-href={item.href}
        >
          {navIcon}
          {navLabel}
          {navBadges}
        </Button>
      ) : (
        <Button
          type="button"
          variant="ghost"
          className={navButtonClassName}
          asChild
          aria-label={collapsed ? collapsedLabel : undefined}
          aria-current={isActive ? "page" : undefined}
        >
          <Link
            href={item.href}
            prefetch={false}
            onClick={onNavigate}
            data-cy="nav-link"
            data-nav-href={item.href}
          >
            {navIcon}
            {navLabel}
            {navBadges}
          </Link>
        </Button>
      )}
      {collapsed ? <DashboardSidebarHoverLabel label={collapsedLabel} /> : null}
    </div>
  );
}

function DashboardNavSectionBlock({
  section,
  pathname,
  collapsed,
  onNavigate,
  onEducationClick,
}: Readonly<{
  section: DashboardNavSection;
  pathname: string;
  collapsed?: boolean;
  onNavigate?: () => void;
  onEducationClick?: () => void;
}>) {
  const hasLabel = section.label.trim().length > 0;
  return (
    <div className={collapsed ? "space-y-1" : "space-y-2"}>
      {!collapsed && hasLabel ? (
        <p className="px-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {section.label}
        </p>
      ) : null}
      <div className="space-y-1">
        {section.items.map((item) => {
          const isActive = isDashboardNavActive(pathname, item.href);
          return (
            <DashboardNavItem
              key={item.href}
              item={item}
              isActive={isActive}
              collapsed={collapsed}
              onNavigate={onNavigate}
              onEducationClick={onEducationClick}
            />
          );
        })}
      </div>
    </div>
  );
}

function DashboardLayoutInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");
  useGuestConsumerSavedStateCleanup();
  const { data: user, isLoading: sessionLoading } = useCurrentUser();
  const consumerSavedShellSnapshot = useConsumerSavedShellSnapshot();
  const { followedSlugs } = useBusinessFollows();
  const { itemKeys: favoriteItemKeys } = useClientFavorites();
  const followCount = Math.max(
    followedSlugs.length,
    consumerSavedShellSnapshot?.followedSlugs.length ?? 0,
  );
  const favoritesCount = Math.max(
    favoriteItemKeys.length,
    consumerSavedShellSnapshot?.favoriteKeys.length ?? 0,
  );
  const showOwnerMyPage = hasOwnerNavAccess(user);
  const showOwnerOverview = canAccessOwnerOverview(user);
  const isBrowseShell = user == null || isBrowseShellUser(user);
  const showFollowingNav = canFollowBusiness(user);
  const [deferNonCriticalShellWork, setDeferNonCriticalShellWork] =
    useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const enable = () => setDeferNonCriticalShellWork(true);
    const idleId = window.requestIdleCallback?.(enable, { timeout: 2_500 });
    const timeoutId = idleId == null ? window.setTimeout(enable, 2_000) : null;
    return () => {
      if (idleId != null) window.cancelIdleCallback(idleId);
      if (timeoutId != null) window.clearTimeout(timeoutId);
    };
  }, []);
  usePruneStaleFollows(
    followedSlugs,
    showFollowingNav &&
      user != null &&
      !sessionLoading &&
      deferNonCriticalShellWork,
  );
  const showFavoritesNav = canAddToFavorites(user);
  const showRequestsNav = canAddToRequest(user);
  const canPollUnreadMessages = canAccessMessages(user);
  const onHomePage = pathname === "/";
  const onRequestsPage = isRequestsWorkspace(pathname);
  const useUnifiedMobileChrome =
    onHomePage || onRequestsPage || isConsumerBrowsePath(pathname);
  const [messagesPollReady, setMessagesPollReady] = useState(!onHomePage);
  useEffect(() => {
    if (!onHomePage) {
      // Defer is only for home; other routes enable polling immediately after navigation.
      queueMicrotask(() => setMessagesPollReady(true));
      return;
    }
    const timeoutId = window.setTimeout(() => setMessagesPollReady(true), 3_000);
    return () => window.clearTimeout(timeoutId);
  }, [onHomePage]);
  const { data: conversationThreads } = useConversations(
    canPollUnreadMessages && messagesPollReady,
    {
      refetchInterval: canPollUnreadMessages
        ? onRequestsPage
          ? CONVERSATIONS_POLL_ACTIVE_MS
          : CONVERSATIONS_POLL_IDLE_MS
        : false,
      refetchOnWindowFocus: canPollUnreadMessages,
    },
  );
  const unreadMessagesCount = countUnreadConversations(conversationThreads);
  const showMobileUnreadHint = unreadMessagesCount > 0 && showRequestsNav;
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [educationOpen, setEducationOpen] = useState(false);
  const hasHydrated = useHasHydrated();

  useEffect(() => {
    if (sessionLoading) return;

    if (isBrowseShell) {
      if (isSellerOnlyPath(pathname) && !showOwnerMyPage) {
        router.replace("/");
        return;
      }
      if (
        pathname === "/overview" &&
        user &&
        hasOwnerNavAccess(user) &&
        !showOwnerOverview
      ) {
        router.replace("/");
        return;
      }
      if (!user && isProtectedPath(pathname)) {
        router.replace(`/sign-in?next=${encodeURIComponent(pathname)}`);
        return;
      }
      return;
    }
  }, [
    sessionLoading,
    isBrowseShell,
    pathname,
    router,
    showOwnerMyPage,
    showOwnerOverview,
    user,
  ]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const savedCollapsed = readInitialSidebarCollapsed();
    if (!savedCollapsed) return;
    const frame = window.requestAnimationFrame(() => {
      setSidebarCollapsed(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      persistSidebarCollapsed(next);
      return next;
    });
  };

  const navSections = useMemo((): DashboardNavSection[] => {
    const browseNavOptions = {
      showFollowingNav: !sessionLoading && showFollowingNav,
      showFavoritesNav: !sessionLoading && showFavoritesNav,
      showRequestsNav: !sessionLoading && showRequestsNav,
      showNavCounts: !sidebarCollapsed && user != null && !sessionLoading,
      followCount,
      favoritesCount,
      unreadMessagesCount,
    };

    if (isBrowseShell) {
      return browseShellNavSections(t, tCommon, {
        showProfile: !sessionLoading && user != null,
        showPages: !sessionLoading && showOwnerMyPage,
        showOverview: !sessionLoading && showOwnerOverview,
        showMonetization: !sessionLoading,
        showEducationNav: !sessionLoading && user == null,
        ...browseNavOptions,
      });
    }

    const activityItems: DashboardNavItem[] = [
      { href: "/", label: tCommon("nav.home"), icon: Home },
    ];
    const workspaceItems: DashboardNavItem[] = [];

    if (showOwnerMyPage) {
      workspaceItems.push({
        href: "/pages",
        label: t("layout.pages"),
        icon: Files,
      });
    }

    workspaceItems.push({
      href: "/overview",
      label: t("layout.overview"),
      icon: LayoutDashboard,
    });

    return compactNavSections([
      {
        id: "activity",
        label: t("layout.navSections.activity"),
        items: activityItems,
      },
      {
        id: "workspace",
        label: t("layout.navSections.workspace"),
        items: workspaceItems,
      },
      {
        id: "monetization",
        label: t("layout.navSections.monetization"),
        items: [
          {
            href: "/monetization",
            label: t("layout.navSections.monetization"),
            icon: Coins,
          },
        ],
      },
      {
        id: "account",
        label: t("layout.navSections.account"),
        items: [
          {
            href: "/profile",
            label: t("layout.profile"),
            icon: User,
          },
          {
            href: "/settings",
            label: t("layout.settings"),
            icon: Settings,
          },
          { href: "/about", label: tCommon("nav.about"), icon: Info },
        ],
      },
    ]);
  }, [
    isBrowseShell,
    showOwnerMyPage,
    showOwnerOverview,
    showFollowingNav,
    showFavoritesNav,
    showRequestsNav,
    sidebarCollapsed,
    followedSlugs.length,
    favoriteItemKeys.length,
    followCount,
    favoritesCount,
    consumerSavedShellSnapshot?.followedSlugs.length,
    consumerSavedShellSnapshot?.favoriteKeys.length,
    unreadMessagesCount,
    user,
    sessionLoading,
    t,
    tCommon,
  ]);

  const closeMobileNav = () => setMobileNavOpen(false);
  const sidebarToggleLabel = sidebarCollapsed
    ? t("layout.expandSidebar")
    : t("layout.collapseSidebar");
  const mobileMenuButton = (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="relative"
      aria-label={
        showMobileUnreadHint
          ? t("layout.requestsUnread", {
              count: unreadMessagesCount,
            })
          : t("layout.openMenu")
      }
    >
      <Menu className="size-6" />
      {showMobileUnreadHint ? (
        <span
          className={cn(
            "absolute right-1.5 top-1.5 size-2 rounded-full ring-2 ring-card",
            sidebarUnreadDotClassName,
          )}
          aria-hidden
        />
      ) : null}
    </Button>
  );

  const mobileNavSheet = hasHydrated ? (
    <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
      <SheetTrigger asChild>{mobileMenuButton}</SheetTrigger>
      <SheetContent
        className="w-[min(calc(100vw-1.5rem),20rem)] sm:w-[24rem]"
        aria-label={t("layout.menuSheetLabel")}
      >
        <div className="mt-8 flex flex-col gap-2">
          {navSections.map((section) => (
            <DashboardNavSectionBlock
              key={section.id}
              section={section}
              pathname={pathname}
              onNavigate={closeMobileNav}
              onEducationClick={() => setEducationOpen(true)}
            />
          ))}
          <DashboardSidebarAuth
            className="mt-2"
            onAfterSignOut={closeMobileNav}
            onNavigate={closeMobileNav}
          />
        </div>
      </SheetContent>
    </Sheet>
  ) : (
    mobileMenuButton
  );

  const pageContent = (
    <>
      <AccountBannedBanner />
      {children}
    </>
  );

  const mainContentPadding = cn(
    "mx-auto w-full max-w-none",
    isPageEditorWorkspace(pathname)
      ? "flex min-h-0 flex-1 flex-col px-3 pb-4 pt-0 sm:px-4 md:px-5 md:pb-6 md:pt-0 lg:px-6"
      : isRequestsWorkspace(pathname)
        ? "flex min-h-0 flex-1 flex-col p-0"
        : onHomePage || isConsumerBrowsePath(pathname)
          ? "flex-1 px-3 pb-4 pt-0 sm:px-4 sm:pt-4 md:px-5 md:py-6 lg:px-6"
          : "flex-1 px-3 py-4 sm:px-4 md:px-5 md:py-6 lg:px-6",
  );

  return (
    <div className="flex min-h-screen w-full bg-muted/30">
      <aside
        className={cn(
          "sticky top-0 z-40 hidden h-svh shrink-0 flex-col border-r bg-card transition-[width] duration-200 lg:flex",
          sidebarCollapsed ? "w-16 overflow-visible" : "w-64",
        )}
      >
        <div className="flex h-16 shrink-0 items-center gap-2 px-3">
          <AppLogo
            showLabel={!sidebarCollapsed}
            iconWrapperClassName={dashboardSidebarIconRailClassName()}
            className="min-w-0 flex-1 justify-start"
          />
          {!sidebarCollapsed ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="dashboard-sidebar-control size-9 shrink-0"
              onClick={toggleSidebar}
              aria-label={sidebarToggleLabel}
              aria-expanded={!sidebarCollapsed}
            >
              <PanelLeftClose className="size-5" />
            </Button>
          ) : null}
        </div>
        {sidebarCollapsed ? (
          <div className={dashboardSidebarItemShellClassName("px-3 pb-2")}>
            <Button
              type="button"
              variant="ghost"
              className="dashboard-sidebar-control h-9 w-full shrink-0 justify-start gap-0 px-0"
              onClick={toggleSidebar}
              aria-label={sidebarToggleLabel}
              aria-expanded={!sidebarCollapsed}
            >
              <span className={dashboardSidebarIconRailClassName()}>
                <PanelRightOpen className="size-5" />
              </span>
            </Button>
            <DashboardSidebarHoverLabel label={sidebarToggleLabel} />
          </div>
        ) : null}
        <div
          className={cn(
            "flex-1 px-3 py-6",
            sidebarCollapsed
              ? "overflow-visible"
              : "overflow-x-hidden overflow-y-auto",
          )}
        >
          <div className={sidebarCollapsed ? "space-y-4" : "space-y-6"}>
            {navSections.map((section) => (
              <DashboardNavSectionBlock
                key={section.id}
                section={section}
                pathname={pathname}
                collapsed={sidebarCollapsed}
                onEducationClick={() => setEducationOpen(true)}
              />
            ))}
          </div>
        </div>
        <div className="px-3 pb-3 pt-2">
          <DashboardSidebarAuth collapsed={sidebarCollapsed} />
        </div>
      </aside>

      <main
        className={cn(
          "min-w-0 flex-1",
          isFullHeightWorkspace(pathname)
            ? "flex h-svh max-h-svh min-h-0 flex-col overflow-hidden"
            : "flex min-h-screen flex-col",
        )}
      >
        {!useUnifiedMobileChrome ? (
          <ShellMobileHeaderBrandMenu menuSlot={mobileNavSheet} />
        ) : null}
        {useUnifiedMobileChrome ? (
          <HomeMobileChromeProvider menuSlot={mobileNavSheet}>
            <div className={mainContentPadding}>{pageContent}</div>
          </HomeMobileChromeProvider>
        ) : (
          <div className={mainContentPadding}>{pageContent}</div>
        )}
        {!isFullHeightWorkspace(pathname) ? (
          <SiteLegalFooter compact className="mt-auto shrink-0" />
        ) : null}
      </main>

      <DashboardEducationDialog
        open={educationOpen}
        onOpenChange={setEducationOpen}
      />
    </div>
  );
}

export function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardWorkspaceProvider>
      <DashboardLayoutInner>{children}</DashboardLayoutInner>
    </DashboardWorkspaceProvider>
  );
}
