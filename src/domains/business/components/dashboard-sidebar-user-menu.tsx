"use client";

import * as React from "react";
import {
  BookOpen,
  CircleHelp,
  CreditCard,
  Info,
  LogOut,
  MessageCircle,
  MoreHorizontal,
  Settings,
  Sparkles,
  User,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { ProfileAvatar } from "@/domains/auth/components/profile-avatar";
import { ProfileSubscriptionPlansDialog } from "@/domains/auth/components/profile-subscription-plans-dialog";
import { getProfileDisplayName } from "@/domains/auth/profile-display";
import { useSignOut } from "@/domains/auth/mutations/use-sign-out";
import { useUpdateProfile } from "@/domains/auth/mutations/use-update-profile";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import type { SubscriptionTier } from "@/domains/auth/schemas/user-profile";
import { resolveSubscriptionTier } from "@/domains/auth/subscription-tier";
import type { PublicUser } from "@/domains/auth/types/public-user";
import { canSubscribe } from "@/domains/auth/user-role";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { Link, useRouter } from "@/shared/i18n/navigation";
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
  allowSubscribe,
  collapsed,
  onAfterSignOut,
}: Readonly<{
  user: PublicUser;
  tier: SubscriptionTier;
  allowSubscribe: boolean;
  collapsed?: boolean;
  onAfterSignOut?: () => void;
}>) {
  const t = useTranslations("dashboard.layout");
  const tHelp = useTranslations("help.menu");
  const tCommon = useTranslations("common");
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
  const accountEmail = user.email?.trim() ?? "";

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
    if (!allowSubscribe) {
      toast.error(tProfile("subscriptionClientOnly"));
      return;
    }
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
            size={collapsed ? "default" : "icon"}
            className={cn(
              "shrink-0 text-muted-foreground",
              collapsed
                ? "h-9 w-full justify-center px-0"
                : "size-8",
            )}
            aria-label={t("userMenu.openMenu")}
          >
            <MoreHorizontal className="size-5 shrink-0" />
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
            {accountEmail ? (
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {accountEmail}
              </p>
            ) : null}
            {allowSubscribe ? (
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
            ) : null}
          </div>
          <DropdownMenuSeparator className="m-0" />
          <div className="p-1">
            <DropdownMenuItem asChild>
              <Link href="/profile" prefetch={false}>
                <User className="size-4" />
                {t("profile")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/settings" prefetch={false}>
                <Settings className="size-4" />
                {t("settings")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/about" prefetch={false}>
                <Info className="size-4" />
                {tCommon("nav.about")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/pricing" prefetch={false}>
                <CreditCard className="size-4" />
                {tCommon("nav.pricing")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <CircleHelp className="size-4" />
                {tHelp("help")}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem asChild>
                  <Link href="/help/faq" prefetch={false}>
                    <BookOpen className="size-4" />
                    {tHelp("faq")}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/help/contact" prefetch={false}>
                    <MessageCircle className="size-4" />
                    {tHelp("contact")}
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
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

      {allowSubscribe ? (
        <ProfileSubscriptionPlansDialog
          open={plansOpen}
          onOpenChange={handlePlansOpenChange}
          currentTier={tier}
          onSelectTier={handleSelectPlanTier}
          isPending={updateProfile.isPending}
          pendingTier={pendingTier}
        />
      ) : null}
    </>
  );
}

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
  const tier = resolveSubscriptionTier(user);
  const subscriptionLabel = tSubscription(tier);
  const allowSubscribe = canSubscribe(user);

  return (
    <div
      className={cn(
        "flex w-full min-w-0",
        collapsed
          ? "flex-col items-center gap-1"
          : "items-center gap-1 overflow-hidden rounded-lg border bg-muted/40 p-2",
        className,
      )}
    >
      <Link
        href="/profile"
        prefetch={false}
        className={cn(
          "flex items-center rounded-md outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          collapsed
            ? "h-9 w-full shrink-0 justify-center px-0"
            : "min-w-0 flex-1 gap-2 overflow-hidden",
        )}
        aria-label={t("profile")}
        title={displayName}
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
          <p className="truncate text-sm font-medium leading-tight">
            {displayName}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {subscriptionLabel}
          </p>
        </div>
      </Link>
      <UserMenuDropdown
        user={user}
        tier={tier}
        allowSubscribe={allowSubscribe}
        collapsed={collapsed}
        onAfterSignOut={onAfterSignOut}
      />
    </div>
  );
}

