"use client";

import { MoreHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";

import { ProfileAvatar } from "@/domains/auth/components/profile-avatar";
import { UserAccountMenuDropdown } from "@/domains/auth/components/user-account-menu-dropdown";
import {
  DashboardSidebarHoverLabel,
  dashboardSidebarItemShellClassName,
} from "@/domains/business/components/dashboard-sidebar-hover-label";
import { getProfileDisplayName } from "@/domains/auth/profile-display";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { resolveSubscriptionTier } from "@/domains/auth/subscription-tier";
import { resolveUserRoleFromPublicUser } from "@/domains/auth/user-role";
import { Button } from "@/shared/components/ui/button";
import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

type DashboardSidebarUserMenuProps = Readonly<{
  collapsed?: boolean;
  className?: string;
  onAfterSignOut?: () => void;
}>;

export function DashboardSidebarUserMenu({
  collapsed = false,
  className,
  onAfterSignOut,
}: DashboardSidebarUserMenuProps) {
  const t = useTranslations("dashboard.layout");
  const tSubscription = useTranslations("dashboard.layout.subscription");
  const { data: user, isLoading } = useCurrentUser();

  if (isLoading || !user) {
    return null;
  }

  const displayName =
    getProfileDisplayName(user) || t("userMenu.unnamedAccount");
  const role = resolveUserRoleFromPublicUser(user);
  const accountEmail = user.email?.trim() ?? "";
  const tier = resolveSubscriptionTier(user);
  const displayTier = tier === "pro_plus" ? "pro" : tier;
  const subtitle =
    role === "client"
      ? accountEmail
      : tSubscription(displayTier);

  const openMenuLabel = t("userMenu.openMenu");

  return (
    <div
      className={cn(
        "flex w-full min-w-0",
        collapsed
          ? "mx-auto w-fit flex-col items-center gap-1"
          : "items-center gap-1 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 p-2",
        className,
      )}
    >
      <div
        className={dashboardSidebarItemShellClassName(
          collapsed ? "w-fit" : "min-w-0 flex-1",
        )}
      >
        <Link
          href="/profile"
          prefetch={false}
          className={cn(
            "flex items-center rounded-lg outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-neutral-300 focus-visible:ring-offset-2",
            collapsed
              ? "mx-auto h-9 w-9 shrink-0 justify-center px-0 hover:opacity-80"
              : "min-w-0 w-full gap-2 overflow-hidden",
          )}
          aria-label={displayName}
        >
          <ProfileAvatar user={user} className="shrink-0" />
          <div
            className={cn(
              "min-w-0 overflow-hidden transition-[opacity,width,margin] duration-200 ease-out",
              collapsed
                ? "pointer-events-none ml-0 w-0 opacity-0"
                : "ml-0 flex-1 opacity-100",
            )}
          >
            <p className="truncate text-sm font-medium leading-tight text-black">
              {displayName}
            </p>
            {subtitle ? (
              <p className="truncate text-xs text-neutral-500">{subtitle}</p>
            ) : null}
          </div>
        </Link>
        {collapsed ? <DashboardSidebarHoverLabel label={displayName} /> : null}
      </div>
      <div
        className={dashboardSidebarItemShellClassName(
          collapsed ? "w-fit" : "shrink-0",
        )}
      >
        <UserAccountMenuDropdown
          user={user}
          side={collapsed ? "right" : "top"}
          align="end"
          onAfterSignOut={onAfterSignOut}
          trigger={
            <Button
              type="button"
              variant="ghost"
              size={collapsed ? "default" : "icon"}
              className={cn(
                "dashboard-sidebar-control shrink-0",
                collapsed ? "mx-auto h-9 w-9 justify-center px-0" : "size-8",
              )}
              aria-label={openMenuLabel}
            >
              <MoreHorizontal className="size-5 shrink-0" />
            </Button>
          }
        />
        {collapsed ? <DashboardSidebarHoverLabel label={openMenuLabel} /> : null}
      </div>
    </div>
  );
}
