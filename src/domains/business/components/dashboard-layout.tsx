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
  Store,
  User,
} from "lucide-react";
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

function browseShellNavItems(
  t: ReturnType<typeof useTranslations<"dashboard">>,
  tCommon: ReturnType<typeof useTranslations<"common">>,
  options: Readonly<{
    showProfile: boolean;
    showPages: boolean;
    showOverview: boolean;
  }>,
): { href: string; label: string; icon: LucideIcon }[] {
  const items: { href: string; label: string; icon: LucideIcon }[] = [
    { href: "/", label: tCommon("nav.home"), icon: Home },
  ];

  if (options.showPages) {
    items.push({
      href: "/pages",
      label: t("layout.pages"),
      icon: Store,
    });
  }

  if (options.showOverview) {
    items.push({
      href: "/overview",
      label: t("layout.overview"),
      icon: LayoutDashboard,
    });
  }

  if (options.showProfile) {
    items.push(
      {
        href: "/pricing",
        label: tCommon("nav.pricing"),
        icon: CreditCard,
      },
      {
        href: "/profile",
        label: t("layout.profile"),
        icon: User,
      },
    );
  }

  items.push(
    {
      href: "/settings",
      label: t("layout.settings"),
      icon: Settings,
    },
    { href: "/about", label: tCommon("nav.about"), icon: Info },
  );

  return items;
}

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

  if (collapsed) {
    return (
      <Button
        variant="ghost"
        size="icon"
        className={dashboardNavButtonClass(isActive, "size-9 shrink-0")}
        asChild
        aria-label={item.label}
        title={item.label}
      >
        <Link href={item.href} prefetch={false} onClick={onNavigate}>
          <Icon className="size-5" aria-hidden />
        </Link>
      </Button>
    );
  }

  return (
    <Link href={item.href} prefetch={false} onClick={onNavigate}>
      <Button
        variant="ghost"
        className={dashboardNavButtonClass(isActive, "w-full justify-start")}
      >
        <Icon className="mr-3 size-5 shrink-0" aria-hidden />
        {item.label}
      </Button>
    </Link>
  );
}

function DashboardLayoutInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");
  const { data: user, isLoading: sessionLoading } = useCurrentUser();
  const showOwnerMyPage = hasOwnerNavAccess(user);
  const showSellerOverview = hasSellerOverviewAccess(user);
  const isBrowseShell =
    user == null || isBrowseShellUser(user);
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

  const navItems = useMemo((): { href: string; label: string; icon: LucideIcon }[] => {
    if (isBrowseShell) {
      return browseShellNavItems(t, tCommon, {
        showProfile: user != null,
        showPages: showOwnerMyPage,
        showOverview: showSellerOverview,
      });
    }

    const items: { href: string; label: string; icon: LucideIcon }[] = [
      { href: "/", label: tCommon("nav.home"), icon: Home },
    ];

    if (showOwnerMyPage) {
      items.push({
        href: "/pages",
        label: t("layout.pages"),
        icon: Store,
      });
    }

    items.push({
      href: "/overview",
      label: t("layout.overview"),
      icon: LayoutDashboard,
    });

    items.push(
      {
        href: "/pricing",
        label: tCommon("nav.pricing"),
        icon: CreditCard,
      },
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
    );

    return items;
  }, [isBrowseShell, showOwnerMyPage, showSellerOverview, user, t, tCommon]);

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
        <div
          className={cn(
            "h-16 flex items-center shrink-0",
            sidebarCollapsed ? "justify-center px-2" : "justify-between px-4",
          )}
        >
          <AppLogo
            showLabel={!sidebarCollapsed}
            className={cn(
              sidebarCollapsed ? "justify-center gap-0" : undefined,
            )}
          />
          {!sidebarCollapsed ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0"
              onClick={toggleSidebar}
              aria-label={sidebarToggleLabel}
              aria-expanded={!sidebarCollapsed}
            >
              <PanelLeftClose className="size-5" />
            </Button>
          ) : null}
        </div>
        {sidebarCollapsed ? (
          <div className="flex justify-center pb-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9"
              onClick={toggleSidebar}
              aria-label={sidebarToggleLabel}
              aria-expanded={!sidebarCollapsed}
            >
              <PanelRightOpen className="size-5" />
            </Button>
          </div>
        ) : null}
        <div
          className={cn(
            "flex-1 py-6 space-y-1",
            sidebarCollapsed
              ? "px-2 flex flex-col items-center"
              : "px-4",
          )}
        >
          {navItems.map((item) => {
            const isActive = isDashboardNavActive(pathname, item.href);
            return (
              <DashboardNavItem
                key={item.href}
                item={item}
                isActive={isActive}
                collapsed={sidebarCollapsed}
              />
            );
          })}
        </div>
        <div
          className={cn(
            "p-4",
            sidebarCollapsed && "flex justify-center",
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
                  {navItems.map((item) => {
                    const isActive = isDashboardNavActive(pathname, item.href);
                    return (
                      <Button
                        key={item.href}
                        variant="ghost"
                        className={dashboardNavButtonClass(
                          isActive,
                          "w-full justify-start",
                        )}
                        asChild
                      >
                        <Link href={item.href} prefetch={false} onClick={closeMobileNav}>
                          <item.icon className="mr-3 size-5 shrink-0" aria-hidden />
                          {item.label}
                        </Link>
                      </Button>
                    );
                  })}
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
