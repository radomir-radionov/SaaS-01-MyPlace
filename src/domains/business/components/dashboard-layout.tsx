"use client";

import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { Link, usePathname, useRouter } from "@/shared/i18n/navigation";
import {
  hasOwnerNavAccess,
  isBrowseShellUser,
} from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { Button } from "@/shared/components/ui/button";
import { DashboardSidebarAuth } from "@/domains/business/components/dashboard-sidebar-auth";
import {
  DashboardWorkspaceProvider,
  useDashboardWorkspace,
} from "@/domains/business/components/dashboard-workspace-context";
import { cn } from "@/shared/lib/utils";
import { useTranslations } from "next-intl";
import {
  Calendar,
  CreditCard,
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

/** Seller-only routes; blocked in the client browse shell. */
const SHELL_BROWSE_BLOCKED_PATHS = ["/your-page", "/pages"] as const;

/** Browse-shell routes that require a signed-in session. */
const SHELL_BROWSE_AUTH_PATHS = ["/profile"] as const;

function browseShellNavItems(
  t: ReturnType<typeof useTranslations<"dashboard">>,
  tCommon: ReturnType<typeof useTranslations<"common">>,
  options: Readonly<{ showProfile: boolean; showPages: boolean }>,
): { href: string; label: string; icon: LucideIcon }[] {
  const items: { href: string; label: string; icon: LucideIcon }[] = [
    { href: "/", label: tCommon("nav.home"), icon: LayoutDashboard },
  ];

  if (options.showPages) {
    items.push({
      href: "/pages",
      label: t("layout.pages"),
      icon: Store,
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
        variant={isActive ? "secondary" : "ghost"}
        size="icon"
        className={cn(
          "size-9 shrink-0",
          isActive ? "text-primary font-medium" : "text-muted-foreground",
        )}
        asChild
        aria-label={item.label}
        title={item.label}
      >
        <Link href={item.href} prefetch={false} onClick={onNavigate}>
          <Icon
            className={cn(
              "size-5",
              isActive ? "text-primary" : "text-muted-foreground",
            )}
          />
        </Link>
      </Button>
    );
  }

  return (
    <Link href={item.href} prefetch={false} onClick={onNavigate}>
      <Button
        variant={isActive ? "secondary" : "ghost"}
        className={cn(
          "w-full justify-start",
          isActive ? "text-primary font-medium" : "text-muted-foreground",
        )}
      >
        <Icon
          className={cn(
            "mr-3 size-5",
            isActive ? "text-primary" : "text-muted-foreground",
          )}
        />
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
  const { ownedBusinesses, isLoading: workspaceLoading } =
    useDashboardWorkspace();
  const workspaceReady = user == null || !workspaceLoading;
  const showOwnerMyPage = hasOwnerNavAccess(user);
  const isBrowseShell =
    sessionLoading || !workspaceReady
      ? user == null || !hasOwnerNavAccess(user)
      : isBrowseShellUser(user, ownedBusinesses.length);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (sessionLoading) return;

    if (isBrowseShell) {
      if (
        (SHELL_BROWSE_BLOCKED_PATHS as readonly string[]).includes(pathname) &&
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
      });
    }

    const items: { href: string; label: string; icon: LucideIcon }[] = [
      { href: "/", label: t("layout.overview"), icon: LayoutDashboard },
    ];

    if (showOwnerMyPage) {
      items.push({
        href: "/pages",
        label: t("layout.pages"),
        icon: Store,
      });
    }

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
  }, [isBrowseShell, showOwnerMyPage, user, t, tCommon]);

  const closeMobileNav = () => setMobileNavOpen(false);
  const sidebarToggleLabel = sidebarCollapsed
    ? t("layout.expandSidebar")
    : t("layout.collapseSidebar");

  return (
    <div className="min-h-screen bg-muted/30 flex">
      <aside
        className={cn(
          "bg-card border-r fixed inset-y-0 left-0 z-40 hidden md:flex flex-col transition-[width] duration-200",
          sidebarCollapsed ? "w-16" : "w-64",
        )}
      >
        <div
          className={cn(
            "h-16 flex items-center shrink-0",
            sidebarCollapsed ? "justify-center px-2" : "justify-between px-4",
          )}
        >
          <Link
            href="/"
            className={cn(
              "flex items-center cursor-pointer min-w-0",
              sidebarCollapsed ? "justify-center" : "gap-2",
            )}
            title="MyPlace"
          >
            <div className="size-8 shrink-0 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
              <Calendar className="size-5" />
            </div>
            {!sidebarCollapsed ? (
              <span className="truncate font-heading font-bold text-xl tracking-tight">
                MyPlace
              </span>
            ) : null}
          </Link>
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
            const isActive = pathname === item.href;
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
          "flex-1 min-h-screen transition-[margin] duration-200",
          sidebarCollapsed ? "md:ml-16" : "md:ml-64",
        )}
      >
        <div className="h-16 bg-card border-b flex items-center justify-between gap-2 px-4 sm:px-6 md:hidden sticky top-0 z-30">
          <Link href="/" className="flex min-w-0 items-center gap-2">
            <div className="size-8 shrink-0 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
              <Calendar className="size-5" />
            </div>
            <span className="font-heading font-bold text-xl tracking-tight truncate">
              MyPlace
            </span>
          </Link>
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
                    const isActive = pathname === item.href;
                    return (
                      <Button
                        key={item.href}
                        variant={isActive ? "secondary" : "ghost"}
                        className={cn(
                          "w-full justify-start",
                          isActive
                            ? "text-primary font-medium"
                            : "text-muted-foreground",
                        )}
                        asChild
                      >
                        <Link href={item.href} prefetch={false} onClick={closeMobileNav}>
                          <item.icon
                            className={cn(
                              "mr-3 size-5",
                              isActive
                                ? "text-primary"
                                : "text-muted-foreground",
                            )}
                          />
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
        <div className="container mx-auto p-6 md:p-8 max-w-6xl">{children}</div>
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
