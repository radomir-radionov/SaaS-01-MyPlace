"use client";

import { LogOut, MoreHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";

import {
  getProfileAvatarUrl,
  getProfileDisplayName,
  getProfileInitials,
} from "@/domains/auth/profile-display";
import { useSignOut } from "@/domains/auth/mutations/use-sign-out";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import {
  formatSubscriptionTierLabel,
  resolveSubscriptionTier,
} from "@/domains/auth/subscription-tier";
import type { PublicUser } from "@/domains/auth/types/public-user";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { useRouter } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

type DashboardSidebarUserMenuProps = Readonly<{
  collapsed?: boolean;
  className?: string;
  onAfterSignOut?: () => void;
}>;

function ProfileAvatar({
  user,
  className,
  title,
}: Readonly<{ user: PublicUser; className?: string; title?: string }>) {
  const avatarUrl = getProfileAvatarUrl(user);
  const initials = getProfileInitials(user);

  return (
    <div
      title={title}
      className={cn(
        "relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted",
        avatarUrl && "border-transparent bg-transparent",
        className,
      )}
    >
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- user-provided URL from Storage
        <img src={avatarUrl} alt="" className="size-full object-cover" />
      ) : (
        <span className="text-xs font-semibold text-foreground">{initials}</span>
      )}
    </div>
  );
}

function UserMenuDropdown({
  user,
  collapsed,
  onAfterSignOut,
}: Readonly<{
  user: PublicUser;
  collapsed?: boolean;
  onAfterSignOut?: () => void;
}>) {
  const t = useTranslations("dashboard.layout");
  const router = useRouter();
  const signOut = useSignOut();

  const displayName = getProfileDisplayName(user);

  function handleSignOut() {
    signOut.mutate(undefined, {
      onSuccess: () => {
        onAfterSignOut?.();
        router.replace("/");
        router.refresh();
      },
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 text-muted-foreground"
          aria-label={t("userMenu.openMenu")}
        >
          <MoreHorizontal className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={collapsed ? "right" : "top"}
        align="end"
        className="w-56"
      >
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col gap-0.5">
            <p className="truncate text-sm font-semibold leading-none">
              {displayName}
            </p>
            {user.email ? (
              <p className="truncate text-xs font-normal text-muted-foreground">
                {user.email}
              </p>
            ) : null}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
          disabled={signOut.isPending}
          onSelect={(e) => {
            e.preventDefault();
            handleSignOut();
          }}
        >
          <LogOut className="size-4" />
          {t("logOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function DashboardSidebarUserMenu({
  collapsed = false,
  className,
  onAfterSignOut,
}: DashboardSidebarUserMenuProps) {
  const t = useTranslations("dashboard.layout");
  const { data: user, isLoading } = useCurrentUser();

  if (isLoading || !user) {
    return null;
  }

  const displayName = getProfileDisplayName(user);
  const tier = resolveSubscriptionTier(user);
  const tierLabel = formatSubscriptionTierLabel(tier, {
    free: t("subscription.free"),
    pro: t("subscription.pro"),
    pro_plus: t("subscription.pro_plus"),
  });

  if (collapsed) {
    return (
      <div className={cn("flex flex-col items-center gap-1", className)}>
        <ProfileAvatar user={user} title={displayName} />
        <UserMenuDropdown
          user={user}
          collapsed
          onAfterSignOut={onAfterSignOut}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex w-full min-w-0 items-center gap-2 rounded-lg border bg-muted/40 p-2",
        className,
      )}
    >
      <ProfileAvatar user={user} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium leading-tight">
          {displayName}
        </p>
        <p className="truncate text-xs text-muted-foreground">{tierLabel}</p>
      </div>
      <UserMenuDropdown user={user} onAfterSignOut={onAfterSignOut} />
    </div>
  );
}
