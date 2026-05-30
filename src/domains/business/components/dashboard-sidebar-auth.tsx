"use client";

import { LogIn, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";

import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { DashboardSidebarUserMenu } from "@/domains/business/components/dashboard-sidebar-user-menu";
import {
  DashboardSidebarHoverLabel,
  dashboardSidebarItemShellClassName,
} from "@/domains/business/components/dashboard-sidebar-hover-label";
import { Button } from "@/shared/components/ui/button";
import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

type DashboardSidebarAuthProps = Readonly<{
  collapsed?: boolean;
  className?: string;
  onAfterSignOut?: () => void;
}>;

export function DashboardSidebarAuth({
  collapsed = false,
  className,
  onAfterSignOut,
}: DashboardSidebarAuthProps) {
  const t = useTranslations("dashboard.layout");
  const { data: user, isLoading } = useCurrentUser();

  if (isLoading) {
    return null;
  }

  if (user) {
    return (
      <DashboardSidebarUserMenu
        collapsed={collapsed}
        className={className}
        onAfterSignOut={onAfterSignOut}
      />
    );
  }

  const signInLabel = t("signIn");

  const signUpLabel = t("signUp");

  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-2", className)}>
      <div className={dashboardSidebarItemShellClassName()}>
        <Button
          variant="outline"
          className={cn(
            "h-9 w-full min-w-0 gap-0 overflow-hidden border-neutral-900 bg-neutral-900 text-white shadow-none hover:bg-neutral-800 hover:text-white",
            collapsed ? "justify-center px-0" : "justify-start px-3",
          )}
          asChild
          aria-label={collapsed ? signInLabel : undefined}
        >
          <Link href="/sign-in">
            <LogIn className="size-5 shrink-0" />
            <span
              className={cn(
                "truncate text-left transition-[margin,opacity,width] duration-200 ease-out",
                collapsed
                  ? "pointer-events-none ml-0 w-0 overflow-hidden opacity-0"
                  : "ml-3 min-w-0 flex-1 opacity-100",
              )}
            >
              {signInLabel}
            </span>
          </Link>
        </Button>
        {collapsed ? <DashboardSidebarHoverLabel label={signInLabel} /> : null}
      </div>
      <div className={dashboardSidebarItemShellClassName()}>
        <Button
          variant="outline"
          className={cn(
            "h-9 w-full min-w-0 gap-0 overflow-hidden",
            collapsed ? "justify-center px-0" : "justify-start px-3",
          )}
          asChild
          aria-label={collapsed ? signUpLabel : undefined}
        >
          <Link href="/sign-up">
            <UserPlus className="size-5 shrink-0" />
            <span
              className={cn(
                "truncate text-left transition-[margin,opacity,width] duration-200 ease-out",
                collapsed
                  ? "pointer-events-none ml-0 w-0 overflow-hidden opacity-0"
                  : "ml-3 min-w-0 flex-1 opacity-100",
              )}
            >
              {signUpLabel}
            </span>
          </Link>
        </Button>
        {collapsed ? <DashboardSidebarHoverLabel label={signUpLabel} /> : null}
      </div>
    </div>
  );
}
