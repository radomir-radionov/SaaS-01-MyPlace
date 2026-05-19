"use client";

import * as React from "react";
import { LogOut, MoreHorizontal, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { ProfileAvatar } from "@/domains/auth/components/profile-avatar";
import { ProfileSubscriptionPlansDialog } from "@/domains/auth/components/profile-subscription-plans-dialog";
import { getProfileDisplayName } from "@/domains/auth/profile-display";
import { useSignOut } from "@/domains/auth/mutations/use-sign-out";
import { useUpdateProfile } from "@/domains/auth/mutations/use-update-profile";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import type { SubscriptionTier } from "@/domains/auth/schemas/user-profile";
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

function nextSubscriptionTier(
  tier: SubscriptionTier,
): SubscriptionTier | null {
  if (tier === "free") return "pro";
  if (tier === "pro") return "pro_plus";
  return null;
}

function UserMenuDropdown({
  user,
  tier,
  tierLabel,
  collapsed,
  onAfterSignOut,
}: Readonly<{
  user: PublicUser;
  tier: SubscriptionTier;
  tierLabel: string;
  collapsed?: boolean;
  onAfterSignOut?: () => void;
}>) {
  const t = useTranslations("dashboard.layout");
  const tProfile = useTranslations("dashboard.profile");
  const tPlans = useTranslations("dashboard.profile.plans");
  const router = useRouter();
  const signOut = useSignOut();
  const updateProfile = useUpdateProfile();

  const [plansOpen, setPlansOpen] = React.useState(false);
  const [pendingTier, setPendingTier] = React.useState<SubscriptionTier | null>(
    null,
  );

  const displayName =
    getProfileDisplayName(user) || t("userMenu.unnamedAccount");

  const upgradeTier = nextSubscriptionTier(tier);
  const planActionLabel = upgradeTier
    ? t("userMenu.upgradeTo", {
        plan: tPlans(`tiers.${upgradeTier}.name` as Parameters<typeof tPlans>[0]),
      })
    : t("userMenu.changePlan");

  function handlePlansOpenChange(open: boolean) {
    setPlansOpen(open);
    if (!open) setPendingTier(null);
  }

  function handleSelectPlanTier(selectedTier: SubscriptionTier) {
    if (selectedTier === tier) return;
    setPendingTier(selectedTier);
    updateProfile.mutate(
      { subscriptionTier: selectedTier },
      {
        onSuccess: () => {
          toast.success(tProfile("plans.saveSuccess"));
          setPlansOpen(false);
          setPendingTier(null);
        },
        onError: (err) => {
          toast.error(
            err instanceof Error ? err.message : tProfile("saveError"),
          );
          setPendingTier(null);
        },
      },
    );
  }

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
    <>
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
          className="w-64 p-0"
        >
          <div className="p-3">
            <p className="truncate text-sm font-semibold leading-none">
              {displayName}
            </p>
            <p className="mt-1 truncate text-xs text-muted-foreground">
              {tierLabel}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3 h-9 w-full justify-center gap-2 font-medium"
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => setPlansOpen(true)}
            >
              <Sparkles className="size-4 shrink-0" aria-hidden />
              {planActionLabel}
            </Button>
          </div>
          <DropdownMenuSeparator className="m-0" />
          <div className="p-1">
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
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      <ProfileSubscriptionPlansDialog
        open={plansOpen}
        onOpenChange={handlePlansOpenChange}
        currentTier={tier}
        onSelectTier={handleSelectPlanTier}
        isPending={updateProfile.isPending}
        pendingTier={pendingTier}
      />
    </>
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

  const displayName =
    getProfileDisplayName(user) || t("userMenu.unnamedAccount");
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
          tier={tier}
          tierLabel={tierLabel}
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
      <UserMenuDropdown
        user={user}
        tier={tier}
        tierLabel={tierLabel}
        onAfterSignOut={onAfterSignOut}
      />
    </div>
  );
}

