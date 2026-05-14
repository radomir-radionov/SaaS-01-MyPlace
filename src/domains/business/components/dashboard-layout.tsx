"use client";

import type {ReactNode} from "react";
import {useState} from "react";
import {Link, usePathname} from "@/shared/i18n/navigation";
import {Button} from "@/shared/components/ui/button";
import {DashboardSignOutButton} from "@/domains/business/components/dashboard-sign-out-button";
import {DashboardWorkspaceProvider, useDashboardWorkspace} from "@/domains/business/components/dashboard-workspace-context";
import {cn} from "@/shared/lib/utils";
import {useTranslations} from "next-intl";
import {Calendar, Home, LayoutDashboard, Menu, Settings} from "lucide-react";
import {Sheet, SheetContent, SheetTrigger} from "@/shared/components/ui/sheet";
import {Badge} from "@/shared/components/ui/badge";

function DashboardSidebarBusinesses() {
  const t = useTranslations("dashboard.layout");
  const {businesses, isLoading} = useDashboardWorkspace();
  if (isLoading || businesses.length === 0) return null;
  return (
    <div className="px-2 pt-4 border-t mt-4">
      <p className="px-2 text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
        {t("yourBusinesses")}
      </p>
      <ul className="space-y-1">
        {businesses.map((b) => (
          <li
            key={b.businessId}
            className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm"
          >
            <span className="truncate font-medium">{b.name}</span>
            <Badge variant="outline" className="shrink-0 text-[10px] capitalize">
              {t(`role.${b.role}`)}
            </Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}

function DashboardLayoutInner({children}: {children: ReactNode}) {
  const pathname = usePathname();
  const t = useTranslations("dashboard");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const navItems = [
    {href: "/dashboard", label: t("layout.overview"), icon: LayoutDashboard},
    {href: "/dashboard/settings", label: t("layout.settings"), icon: Settings},
  ] as const;

  const closeMobileNav = () => setMobileNavOpen(false);

  return (
    <div className="min-h-screen bg-muted/30 flex">
      <aside className="w-64 bg-card border-r fixed inset-y-0 left-0 z-40 hidden md:flex flex-col">
        <div className="h-16 flex items-center px-6 border-b">
          <Link href="/dashboard" className="flex items-center gap-2 cursor-pointer">
            <div className="size-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
              <Calendar className="size-5" />
            </div>
            <span className="font-heading font-bold text-xl tracking-tight">MyPlace</span>
          </Link>
        </div>
        <div className="flex-1 py-6 px-4 space-y-1">
          <Link href="/">
            <Button
              variant="ghost"
              className="w-full justify-start text-muted-foreground hover:text-foreground"
            >
              <Home className="mr-3 size-5 text-muted-foreground" />
              {t("layout.backToSite")}
            </Button>
          </Link>
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={isActive ? "secondary" : "ghost"}
                  className={cn(
                    "w-full justify-start",
                    isActive ? "text-primary font-medium" : "text-muted-foreground",
                  )}
                >
                  <item.icon
                    className={cn(
                      "mr-3 size-5",
                      isActive ? "text-primary" : "text-muted-foreground",
                    )}
                  />
                  {item.label}
                </Button>
              </Link>
            );
          })}
          <DashboardSidebarBusinesses />
        </div>
        <div className="p-4 border-t">
          <DashboardSignOutButton className="w-full justify-start text-destructive hover:bg-destructive/10" />
        </div>
      </aside>

      <main className="flex-1 md:ml-64 min-h-screen">
        <div className="h-16 bg-card border-b flex items-center justify-between gap-2 px-4 sm:px-6 md:hidden sticky top-0 z-30">
          <Link href="/dashboard" className="flex min-w-0 items-center gap-2">
            <div className="size-8 shrink-0 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
              <Calendar className="size-5" />
            </div>
            <span className="font-heading font-bold text-xl tracking-tight truncate">MyPlace</span>
          </Link>
          <div className="flex shrink-0 items-center gap-1">
            <Button variant="ghost" size="icon" asChild>
              <Link href="/" aria-label={t("layout.backToSite")}>
                <Home className="size-5" />
              </Link>
            </Button>
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger asChild>
                <Button type="button" variant="ghost" size="icon" aria-label={t("layout.openMenu")}>
                  <Menu className="size-6" />
                </Button>
              </SheetTrigger>
              <SheetContent className="w-[300px] sm:w-[400px]" aria-label={t("layout.menuSheetLabel")}>
                <div className="flex flex-col gap-2 mt-8">
                  <Button variant="ghost" className="w-full justify-start text-muted-foreground hover:text-foreground" asChild>
                    <Link href="/" onClick={closeMobileNav}>
                      <Home className="mr-3 size-5 text-muted-foreground" />
                      {t("layout.backToSite")}
                    </Link>
                  </Button>
                  {navItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                      <Button
                        key={item.href}
                        variant={isActive ? "secondary" : "ghost"}
                        className={cn(
                          "w-full justify-start",
                          isActive ? "text-primary font-medium" : "text-muted-foreground",
                        )}
                        asChild
                      >
                        <Link href={item.href} onClick={closeMobileNav}>
                          <item.icon
                            className={cn(
                              "mr-3 size-5",
                              isActive ? "text-primary" : "text-muted-foreground",
                            )}
                          />
                          {item.label}
                        </Link>
                      </Button>
                    );
                  })}
                  <DashboardSidebarBusinesses />
                  <div className="h-px bg-border my-2" />
                  <DashboardSignOutButton
                    className="w-full justify-start text-destructive hover:bg-destructive/10"
                    onAfterSignOut={closeMobileNav}
                  />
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

export function DashboardLayout({children}: {children: ReactNode}) {
  return (
    <DashboardWorkspaceProvider>
      <DashboardLayoutInner>{children}</DashboardLayoutInner>
    </DashboardWorkspaceProvider>
  );
}
