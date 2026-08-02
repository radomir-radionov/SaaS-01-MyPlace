"use client";

import { MoreHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";

import { ProfileAvatar } from "@/domains/auth/components/profile-avatar";
import { UserAccountMenuDropdown } from "@/domains/auth/components/user-account-menu-dropdown";
import {
  DashboardSidebarHoverLabel,
  dashboardSidebarIconRailClassName,
  dashboardSidebarItemShellClassName,
} from "@/domains/business/components/dashboard-sidebar-hover-label";
import { getProfileDisplayName } from "@/domains/auth/profile-display";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { Button } from "@/shared/components/ui/button";
import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

type DashboardSidebarUserMenuProps = Readonly<{
  collapsed?: boolean;
  variant?: "sidebar" | "header";
  className?: string;
  onAfterSignOut?: () => void;
  onNavigate?: () => void;
}>;

export function DashboardSidebarUserMenu({
  collapsed = false,
  variant = "sidebar",
  className,
  onAfterSignOut,
  onNavigate,
}: DashboardSidebarUserMenuProps) {
  const t = useTranslations("dashboard.layout");
  const { data: user, isLoading } = useCurrentUser();
  const isHeader = variant === "header";

  if (isLoading || !user) {
    return null;
  }

  const displayName =
    getProfileDisplayName(user) || t("userMenu.unnamedAccount");
  const accountEmail = user.email?.trim() ?? "";
  const subtitle = accountEmail;
  const openMenuLabel = t("userMenu.openMenu");

  if (isHeader) {
    return (
      <UserAccountMenuDropdown
        user={user}
        side="bottom"
        align="end"
        onAfterSignOut={onAfterSignOut}
        onNavigate={onNavigate}
        trigger={
          <button
            type="button"
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-full outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              className,
            )}
            aria-label={openMenuLabel}
            title={displayName}
          >
            <ProfileAvatar user={user} className="size-10" />
          </button>
        }
      />
    );
  }

  return (
    <div
      className={cn(
        "flex min-w-0",
        collapsed
          ? "w-full flex-col gap-1"
          : "w-full items-center gap-1 overflow-hidden rounded-xl border border-border bg-muted/60 p-2",
        className,
      )}
    >
      <div
        className={dashboardSidebarItemShellClassName(
          collapsed ? undefined : "min-w-0 flex-1",
        )}
      >
        <Link
          href="/profile"
          prefetch={false}
          className={cn(
            "flex h-9 w-full items-center justify-start rounded-lg outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            !collapsed && "min-w-0 gap-2 overflow-hidden",
          )}
          aria-label={displayName}
        >
          <span className={dashboardSidebarIconRailClassName()}>
            <ProfileAvatar user={user} className="shrink-0" />
          </span>
          <div
            className={cn(
              "min-w-0 overflow-hidden transition-[opacity,width,margin] duration-200 ease-out",
              collapsed
                ? "pointer-events-none ml-0 w-0 opacity-0"
                : "ml-0 flex-1 opacity-100",
            )}
          >
            <p className="truncate text-sm font-medium leading-tight text-foreground">
              {displayName}
            </p>
            {subtitle ? (
              <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>
        </Link>
        {collapsed ? (
          <DashboardSidebarHoverLabel label={displayName} />
        ) : null}
      </div>
      <div
        className={dashboardSidebarItemShellClassName(
          collapsed ? undefined : "shrink-0",
        )}
      >
        <UserAccountMenuDropdown
          user={user}
          side={collapsed ? "right" : "top"}
          align="end"
          onAfterSignOut={onAfterSignOut}
          onNavigate={onNavigate}
          trigger={
            <Button
              type="button"
              variant="ghost"
              size={collapsed ? undefined : "icon"}
              className={cn(
                "dashboard-sidebar-control shrink-0",
                collapsed
                  ? "h-9 w-full justify-start gap-0 px-0"
                  : "size-8",
              )}
              aria-label={openMenuLabel}
            >
              {collapsed ? (
                <span className={dashboardSidebarIconRailClassName()}>
                  <MoreHorizontal className="size-5 shrink-0" />
                </span>
              ) : (
                <MoreHorizontal className="size-5 shrink-0" />
              )}
            </Button>
          }
        />
        {collapsed ? (
          <DashboardSidebarHoverLabel label={openMenuLabel} />
        ) : null}
      </div>
    </div>
  );
}
