"use client";

import {Link, usePathname} from "@/shared/i18n/navigation";
import {Button} from "@/shared/components/ui/button";
import {
  Calendar,
  LayoutDashboard,
  Settings,
  Users,
  LogOut,
  Briefcase,
} from "lucide-react";
import {cn} from "@/shared/lib/utils";
import {useTranslations} from "next-intl";

function MenuIcon({className}: {className?: string}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <line x1="4" x2="20" y1="12" y2="12" />
      <line x1="4" x2="20" y1="6" y2="6" />
      <line x1="4" x2="20" y1="18" y2="18" />
    </svg>
  );
}

export function DashboardLayout({children}: {children: React.ReactNode}) {
  const pathname = usePathname();
  const t = useTranslations("dashboard");

  const navItems = [
    {href: "/dashboard", label: t("layout.overview"), icon: LayoutDashboard},
    {href: "/dashboard/services", label: t("layout.services"), icon: Briefcase},
    {href: "/dashboard/customers", label: t("layout.customers"), icon: Users},
    {href: "/dashboard/settings", label: t("layout.settings"), icon: Settings},
  ] as const;

  return (
    <div className="min-h-screen bg-muted/30 flex">
      <aside className="w-64 bg-card border-r fixed inset-y-0 left-0 z-40 hidden md:flex flex-col">
        <div className="h-16 flex items-center px-6 border-b">
          <Link href="/" className="flex items-center gap-2 cursor-pointer">
            <div className="size-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
              <Calendar className="size-5" />
            </div>
            <span className="font-heading font-bold text-xl tracking-tight">MyPlace</span>
          </Link>
        </div>
        <div className="flex-1 py-6 px-4 space-y-1">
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
        </div>
        <div className="p-4 border-t">
          <Link href="/">
            <Button
              variant="ghost"
              className="w-full justify-start text-destructive hover:bg-destructive/10"
            >
              <LogOut className="mr-3 size-5" />
              {t("layout.logOut")}
            </Button>
          </Link>
        </div>
      </aside>

      <main className="flex-1 md:ml-64 min-h-screen">
        <div className="h-16 bg-card border-b flex items-center justify-between px-6 md:hidden sticky top-0 z-30">
          <Link href="/" className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
              <Calendar className="size-5" />
            </div>
            <span className="font-heading font-bold text-xl tracking-tight">MyPlace</span>
          </Link>
          <Button variant="ghost" size="icon">
            <MenuIcon className="size-6" />
          </Button>
        </div>
        <div className="container mx-auto p-6 md:p-8 max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
