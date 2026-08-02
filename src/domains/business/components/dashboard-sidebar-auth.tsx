"use client";

import { LogIn, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";

import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { DashboardSidebarUserMenu } from "@/domains/business/components/dashboard-sidebar-user-menu";
import {
  DashboardSidebarHoverLabel,
  dashboardSidebarIconRailClassName,
  dashboardSidebarItemShellClassName,
  dashboardSidebarNavLabelClassName,
} from "@/domains/business/components/dashboard-sidebar-hover-label";
import { Button } from "@/shared/components/ui/button";
import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

type DashboardSidebarAuthProps = Readonly<{
  collapsed?: boolean;
  /** Header row layout: compact horizontal auth controls. */
  variant?: "sidebar" | "header";
  className?: string;
  onAfterSignOut?: () => void;
  onNavigate?: () => void;
}>;

export function DashboardSidebarAuth({
  collapsed = false,
  variant = "sidebar",
  className,
  onAfterSignOut,
  onNavigate,
}: DashboardSidebarAuthProps) {
  const t = useTranslations("dashboard.layout");
  const { data: user, isLoading } = useCurrentUser();
  const isHeader = variant === "header";

  if (isLoading) {
    return null;
  }

  if (user) {
    return (
      <DashboardSidebarUserMenu
        collapsed={isHeader ? false : collapsed}
        variant={variant}
        className={className}
        onAfterSignOut={onAfterSignOut}
        onNavigate={onNavigate}
      />
    );
  }

  const signInLabel = t("signIn");
  const signUpLabel = t("signUp");

  if (isHeader) {
    return (
      <div className={cn("flex shrink-0 items-center gap-2", className)}>
        <Button
          type="button"
          variant="gradient"
          size="sm"
          className="h-9 rounded-xl px-3.5 text-sm !shadow-sm"
          asChild
        >
          <Link href="/sign-in" prefetch={false}>
            <LogIn className="size-4" />
            <span className="hidden sm:inline">{signInLabel}</span>
          </Link>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="business-btn-secondary hidden h-9 rounded-xl px-3.5 text-sm text-brand-text sm:inline-flex"
          asChild
        >
          <Link href="/sign-up" prefetch={false}>
            <UserPlus className="size-4" />
            {signUpLabel}
          </Link>
        </Button>
      </div>
    );
  }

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
            <span className={dashboardSidebarNavLabelClassName(collapsed)}>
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
                dashboardSidebarNavLabelClassName(collapsed),
                !collapsed && "max-w-[12rem]",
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
