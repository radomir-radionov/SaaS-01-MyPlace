"use client";

import { LogIn, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";

import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { DashboardSidebarUserMenu } from "@/domains/business/components/dashboard-sidebar-user-menu";
import {
  DashboardSidebarHoverLabel,
  dashboardSidebarIconRailClassName,
  dashboardSidebarItemShellClassName,
} from "@/domains/business/components/dashboard-sidebar-hover-label";
import { Button } from "@/shared/components/ui/button";
import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

type DashboardSidebarAuthProps = Readonly<{
  collapsed?: boolean;
  className?: string;
  onAfterSignOut?: () => void;
  onNavigate?: () => void;
}>;

export function DashboardSidebarAuth({
  collapsed = false,
  className,
  onAfterSignOut,
  onNavigate,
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
        onNavigate={onNavigate}
      />
    );
  }

  const signInLabel = t("signIn");

  const signUpLabel = t("signUp");

  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-1", className)}>
      <div className={dashboardSidebarItemShellClassName()}>
        <Button
          type="button"
          variant="gradient"
          className="h-9 w-full min-w-0 justify-start gap-0 overflow-hidden rounded-xl px-0 !shadow-sm"
          asChild
          aria-label={collapsed ? signInLabel : undefined}
        >
          <Link href="/sign-in" prefetch={false}>
            <span className={dashboardSidebarIconRailClassName()}>
              <LogIn className="size-5 shrink-0" />
            </span>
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
          type="button"
          variant="outline"
          className={cn(
            "business-btn-secondary h-9 w-full min-w-0 justify-start gap-0 overflow-hidden rounded-xl px-0 !py-0 text-brand-text",
            !collapsed && "pr-3",
          )}
          asChild
          aria-label={collapsed ? signUpLabel : undefined}
        >
          <Link href="/sign-up" prefetch={false}>
            <span className={dashboardSidebarIconRailClassName()}>
              <UserPlus className="size-5 shrink-0" />
            </span>
            <span
              className={cn(
                "truncate text-left transition-[margin,opacity,width] duration-200 ease-out",
                collapsed
                  ? "pointer-events-none ml-0 w-0 overflow-hidden opacity-0"
                  : "ml-3 max-w-[12rem] truncate opacity-100",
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
