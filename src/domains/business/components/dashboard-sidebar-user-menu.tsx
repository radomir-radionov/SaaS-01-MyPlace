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
import {
  canAccessPricing,
  canSubscribe,
  resolveUserRoleFromPublicUser,
} from "@/domains/auth/user-role";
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
import { Link, usePathname, useRouter } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

type DashboardSidebarUserMenuProps = Readonly<{
  collapsed?: boolean;
  className?: string;
  onAfterSignOut?: () => void;
}>;

function isUserMenuLinkActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (href !== "/" && pathname.startsWith(`${href}/`)) return true;
  return false;
}

function userMenuItemClass(isActive: boolean) {
  return cn("dashboard-user-menu-item", isActive && "dashboard-user-menu-item-active");
}

function userMenuSubTriggerClass(isActive: boolean) {
  return cn(
    "dashboard-user-menu-subtrigger",
    isActive && "dashboard-user-menu-subtrigger-active",
  );
}

function nextSubscriptionTier(
  tier: SubscriptionTier,
): SubscriptionTier | null {
  if (tier === "free") return "pro";
  return null;
}

function UserMenuDropdown({
  user,
  tier,
  allowSubscribe,
  showPricingLink,
  collapsed,
  onAfterSignOut,
}: Readonly<{
  user: PublicUser;
  tier: SubscriptionTier;
  allowSubscribe: boolean;
  showPricingLink: boolean;
  collapsed?: boolean;
  onAfterSignOut?: () => void;
}>) {
  const t = useTranslations("dashboard.layout");
  const tHelp = useTranslations("help.menu");
  const tCommon = useTranslations("common");
  const tProfile = useTranslations("dashboard.profile");
  const tPlans = useTranslations("dashboard.profile.plans");
  const router = useRouter();
  const pathname = usePathname();
  const signOut = useSignOut();
  const updateProfile = useUpdateProfile();

  const [menuOpen, setMenuOpen] = React.useState(false);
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
    if (open) setMenuOpen(false);
    if (!open) setPendingTier(null);
  }

  function openPlansDialog() {
    setMenuOpen(false);
    setPlansOpen(true);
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
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size={collapsed ? "default" : "icon"}
            className={cn(
              "dashboard-sidebar-control shrink-0",
              collapsed ? "h-9 w-full justify-center px-0" : "size-8",
            )}
            aria-label={t("userMenu.openMenu")}
          >
            <MoreHorizontal className="size-5 shrink-0" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side={collapsed ? "right" : "top"}
          align="end"
          className="w-64 rounded-xl border-neutral-200 p-0 shadow-lg"
        >
          <div className="p-3">
            <p className="truncate text-sm font-semibold leading-none text-black">
              {displayName}
            </p>
            {accountEmail ? (
              <p className="mt-1 truncate text-xs text-neutral-500">
                {accountEmail}
              </p>
            ) : null}
            {allowSubscribe ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="dashboard-upgrade-cta mt-3 w-full"
                onPointerDown={(e) => e.preventDefault()}
                onClick={openPlansDialog}
              >
                <Sparkles className="size-4 shrink-0" aria-hidden />
                {planActionLabel}
              </Button>
            ) : null}
          </div>
          <DropdownMenuSeparator className="m-0 bg-neutral-200" />
          <div className="p-1">
            <DropdownMenuItem asChild className={userMenuItemClass(isUserMenuLinkActive(pathname, "/profile"))}>
              <Link href="/profile" prefetch={false}>
                <User className="size-4" />
                {t("profile")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className={userMenuItemClass(isUserMenuLinkActive(pathname, "/settings"))}>
              <Link href="/settings" prefetch={false}>
                <Settings className="size-4" />
                {t("settings")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className={userMenuItemClass(isUserMenuLinkActive(pathname, "/about"))}>
              <Link href="/about" prefetch={false}>
                <Info className="size-4" />
                {tCommon("nav.about")}
              </Link>
            </DropdownMenuItem>
            {showPricingLink ? (
              <DropdownMenuItem asChild className={userMenuItemClass(isUserMenuLinkActive(pathname, "/pricing"))}>
                <Link href="/pricing" prefetch={false}>
                  <CreditCard className="size-4" />
                  {tCommon("nav.pricing")}
                </Link>
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuSub>
              <DropdownMenuSubTrigger
                className={userMenuSubTriggerClass(isUserMenuLinkActive(pathname, "/help"))}
              >
                <CircleHelp className="size-4" />
                {tHelp("help")}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="rounded-xl border-neutral-200">
                <DropdownMenuItem
                  asChild
                  className={userMenuItemClass(isUserMenuLinkActive(pathname, "/help/faq"))}
                >
                  <Link href="/help/faq" prefetch={false}>
                    <BookOpen className="size-4" />
                    {tHelp("faq")}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  asChild
                  className={userMenuItemClass(isUserMenuLinkActive(pathname, "/help/contact"))}
                >
                  <Link href="/help/contact" prefetch={false}>
                    <MessageCircle className="size-4" />
                    {tHelp("contact")}
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </div>
          <DropdownMenuSeparator className="m-0 bg-neutral-200" />
          <div className="p-1">
            <DropdownMenuItem
              className="dashboard-user-menu-item-destructive"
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
  const role = resolveUserRoleFromPublicUser(user);
  const accountEmail = user.email?.trim() ?? "";
  const tier = resolveSubscriptionTier(user);
  const displayTier = tier === "pro_plus" ? "pro" : tier;
  const allowSubscribe = canSubscribe(user);
  const showPricingLink = canAccessPricing(user);
  const subtitle =
    role === "client"
      ? accountEmail
      : tSubscription(displayTier);

  return (
    <div
      className={cn(
        "flex w-full min-w-0",
        collapsed
          ? "flex-col items-center gap-1"
          : "items-center gap-1 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 p-2",
        className,
      )}
    >
      <Link
        href="/profile"
        prefetch={false}
        className={cn(
          "flex items-center rounded-lg outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-neutral-300 focus-visible:ring-offset-2",
          collapsed
            ? "h-9 w-full shrink-0 justify-center px-0 hover:opacity-80"
            : "min-w-0 flex-1 gap-2 overflow-hidden",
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
      <UserMenuDropdown
        user={user}
        tier={tier}
        allowSubscribe={allowSubscribe}
        showPricingLink={showPricingLink}
        collapsed={collapsed}
        onAfterSignOut={onAfterSignOut}
      />
    </div>
  );
}
