"use client";

import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { Link, usePathname, useRouter } from "@/shared/i18n/navigation";
import {
  hasOwnerNavAccess,
  hasSellerOverviewAccess,
  isBrowseShellUser,
} from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { Button } from "@/shared/components/ui/button";
import { DashboardSidebarAuth } from "@/domains/business/components/dashboard-sidebar-auth";
import { DashboardWorkspaceProvider } from "@/domains/business/components/dashboard-workspace-context";
import { AppLogo } from "@/shared/components/app-logo";
import { cn } from "@/shared/lib/utils";
import { useTranslations } from "next-intl";
import {
  CreditCard,
  Home,
  Info,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelRightOpen,
  Settings,
  ShoppingCart,
  Store,
  User,
  UserPlus,
} from "lucide-react";
import { useBusinessFollows } from "@/domains/business/hooks/use-business-follows";
import { useClientCart } from "@/domains/business/hooks/use-client-cart";
import { resolveUserRoleFromPublicUser } from "@/domains/auth/user-role";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/shared/components/ui/sheet";

const SIDEBAR_STORAGE_KEY = "dashboard-sidebar-collapsed";

const dashboardNavButtonClass = (isActive: boolean, extra?: string) =>
  cn(
    "transition-colors",
    extra,
    isActive ? "font-medium dashboard-nav-active" : "dashboard-nav-idle",
  );

type DashboardNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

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

function isDashboardNavActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (href !== "/" && pathname.startsWith(`${href}/`)) return true;
  return false;
}

/** Browse-shell routes that require a signed-in session. */
const SHELL_BROWSE_AUTH_PATHS = ["/profile"] as const;

function navLabel(base: string, count: number, showCount: boolean): string {
  if (!showCount || count <= 0) return base;
  return `${base} (${count})`;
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
    showConsumerLists: boolean;
    showNavCounts: boolean;
    followCount: number;
    cartCount: number;
  }>,
): DashboardNavSection[] {
  const activityItems: DashboardNavItem[] = [
    { href: "/", label: tCommon("nav.home"), icon: Home },
  ];

  if (options.showConsumerLists) {
    activityItems.push(
      {
        href: "/following",
        label: navLabel(
          t("layout.following"),
          options.followCount,
          options.showNavCounts,
        ),
        icon: UserPlus,
      },
      {
        href: "/cart",
        label: navLabel(
          t("layout.cart"),
          options.cartCount,
          options.showNavCounts,
        ),
        icon: ShoppingCart,
      },
    );
  }

  const showSellerWorkspace = options.showPages || options.showOverview;
  if (!showSellerWorkspace) {
    return compactNavSections([
      {
        id: "activity",
        label: "",
        items: activityItems,
      },
    ]);
  }

  const workspaceItems: DashboardNavItem[] = [];

  if (options.showPages) {
    workspaceItems.push({
      href: "/pages",
      label: t("layout.pages"),
      icon: Store,
    });
  }

  if (options.showOverview) {
    workspaceItems.push({
      href: "/overview",
      label: t("layout.overview"),
      icon: LayoutDashboard,
    });
  }

  const monetizationItems: DashboardNavItem[] = [];
  const accountItems: DashboardNavItem[] = [];

  if (options.showProfile) {
    monetizationItems.push({
      href: "/pricing",
      label: tCommon("nav.pricing"),
      icon: CreditCard,
    });
    accountItems.push({
      href: "/profile",
      label: t("layout.profile"),
      icon: User,
    });
  }

  accountItems.push(
    {
      href: "/settings",
      label: t("layout.settings"),
      icon: Settings,
    },
    { href: "/about", label: tCommon("nav.about"), icon: Info },
  );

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
      items: monetizationItems,
    },
    {
      id: "account",
      label: t("layout.navSections.account"),
      items: accountItems,
    },
  ]);
}

const sidebarNavLabelClass = (collapsed: boolean) =>
  cn(
    "truncate text-left transition-[margin,opacity,width] duration-200 ease-out",
    collapsed
      ? "pointer-events-none ml-0 w-0 overflow-hidden opacity-0"
      : "ml-3 min-w-0 flex-1 opacity-100",
  );

function DashboardNavItem({
  item,
  isActive,
  collapsed,
  onNavigate,
}: Readonly<{
  item: { href: string; label: string; icon: LucideIcon };
  isActive: boolean;
  collapsed?: boolean;
  onNavigate?: () => void;
}>) {
  const Icon = item.icon;

  return (
    <Link href={item.href} prefetch={false} onClick={onNavigate}>
      <Button
        variant="ghost"
        className={dashboardNavButtonClass(
          isActive,
          "h-9 w-full min-w-0 justify-start gap-0 overflow-hidden px-3",
        )}
        aria-label={collapsed ? item.label : undefined}
        title={collapsed ? item.label : undefined}
      >
        <Icon className="size-5 shrink-0" aria-hidden />
        <span className={sidebarNavLabelClass(collapsed ?? false)}>
          {item.label}
        </span>
      </Button>
    </Link>
  );
}

function DashboardNavSectionBlock({
  section,
  pathname,
  collapsed,
  onNavigate,
}: Readonly<{
  section: DashboardNavSection;
  pathname: string;
  collapsed?: boolean;
  onNavigate?: () => void;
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
  const { data: user, isLoading: sessionLoading } = useCurrentUser();
  const { followedSlugs } = useBusinessFollows();
  const { itemKeys: cartItemKeys } = useClientCart();
  const showOwnerMyPage = hasOwnerNavAccess(user);
  const showSellerOverview = hasSellerOverviewAccess(user);
  const isBrowseShell =
    user == null || isBrowseShellUser(user);
  const showConsumerLists =
    user == null || resolveUserRoleFromPublicUser(user) === "client";
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (sessionLoading) return;

    if (isBrowseShell) {
      if (
        isSellerOnlyPath(pathname) &&
        !showOwnerMyPage
      ) {
        router.replace("/");
        return;
      }
      if (
        !user &&
        (SHELL_BROWSE_AUTH_PATHS as readonly string[]).includes(pathname)
      ) {
        router.replace("/sign-in");
        return;
      }
      return;
    }
  }, [sessionLoading, isBrowseShell, pathname, router, showOwnerMyPage, user]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const navSections = useMemo((): DashboardNavSection[] => {
    const consumerNavOptions = {
      showConsumerLists,
      showNavCounts: !sidebarCollapsed,
      followCount: followedSlugs.length,
      cartCount: cartItemKeys.length,
    };

    if (isBrowseShell) {
      return browseShellNavSections(t, tCommon, {
        showProfile: user != null,
        showPages: showOwnerMyPage,
        showOverview: showSellerOverview,
        ...consumerNavOptions,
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
        icon: Store,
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
            href: "/pricing",
            label: tCommon("nav.pricing"),
            icon: CreditCard,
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
    showSellerOverview,
    showConsumerLists,
    sidebarCollapsed,
    followedSlugs.length,
    cartItemKeys.length,
    user,
    t,
    tCommon,
  ]);

  const closeMobileNav = () => setMobileNavOpen(false);
  const sidebarToggleLabel = sidebarCollapsed
    ? t("layout.expandSidebar")
    : t("layout.collapseSidebar");

  return (
    <div className="flex min-h-screen w-full bg-muted/30">
      <aside
        className={cn(
          "sticky top-0 z-40 hidden h-svh shrink-0 flex-col border-r bg-card transition-[width] duration-200 md:flex",
          sidebarCollapsed ? "w-16" : "w-64",
        )}
      >
        <div className="flex h-16 shrink-0 items-center gap-2 px-3">
          <AppLogo
            showLabel={!sidebarCollapsed}
            className={cn(
              "justify-start",
              sidebarCollapsed ? "w-8 shrink-0 gap-0" : "min-w-0 flex-1 gap-3",
            )}
          />
          {!sidebarCollapsed ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9 shrink-0"
              onClick={toggleSidebar}
              aria-label={sidebarToggleLabel}
              aria-expanded={!sidebarCollapsed}
            >
              <PanelLeftClose className="size-5" />
            </Button>
          ) : null}
        </div>
        {sidebarCollapsed ? (
          <div className="px-3 pb-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9 shrink-0"
              onClick={toggleSidebar}
              aria-label={sidebarToggleLabel}
              aria-expanded={!sidebarCollapsed}
            >
              <PanelRightOpen className="size-5" />
            </Button>
          </div>
        ) : null}
        <div className="flex-1 overflow-x-hidden px-3 py-6">
          <div className={sidebarCollapsed ? "space-y-4" : "space-y-6"}>
            {navSections.map((section) => (
              <DashboardNavSectionBlock
                key={section.id}
                section={section}
                pathname={pathname}
                collapsed={sidebarCollapsed}
              />
            ))}
          </div>
        </div>
        <div
          className={cn(
            sidebarCollapsed ? "px-2 py-3" : "p-3",
          )}
        >
          <DashboardSidebarAuth collapsed={sidebarCollapsed} />
        </div>
      </aside>

      <main
        className={cn(
          "min-w-0 flex-1",
          isPageEditorWorkspace(pathname)
            ? "flex h-svh max-h-svh min-h-0 flex-col overflow-hidden"
            : "min-h-screen",
        )}
      >
        <div className="h-16 bg-card border-b flex items-center justify-between gap-2 px-4 sm:px-6 md:hidden sticky top-0 z-30">
          <AppLogo labelClassName="hidden sm:block" />
          <div className="flex shrink-0 items-center gap-1">
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("layout.openMenu")}
                >
                  <Menu className="size-6" />
                </Button>
              </SheetTrigger>
              <SheetContent
                className="w-[300px] sm:w-[400px]"
                aria-label={t("layout.menuSheetLabel")}
              >
                <div className="flex flex-col gap-2 mt-8">
                  {navSections.map((section) => (
                    <DashboardNavSectionBlock
                      key={section.id}
                      section={section}
                      pathname={pathname}
                      onNavigate={closeMobileNav}
                    />
                  ))}
                  <div className="h-px bg-border my-2" />
                  <DashboardSidebarAuth onAfterSignOut={closeMobileNav} />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
        <div
          className={cn(
            "mx-auto w-full max-w-none",
            isPageEditorWorkspace(pathname)
              ? "flex min-h-0 flex-1 flex-col px-3 pb-4 pt-0 md:px-5 md:pb-6 md:pt-0"
              : pathname === "/"
                ? "px-3 py-4 md:px-5 md:py-5"
                : "px-3 py-4 md:px-5 md:py-6",
          )}
        >
          {children}
        </div>
      </main>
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
