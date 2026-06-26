"use client";

import * as React from "react";
import {
  BookOpen,
  ChevronRight,
  CircleHelp,
  CreditCard,
  Info,
  LogOut,
  MessageCircle,
  Settings,
  Sparkles,
  User,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { ProfileSubscriptionPlansDialog } from "@/domains/auth/components/profile-subscription-plans-dialog";
import { getProfileDisplayName } from "@/domains/auth/profile-display";
import { useSignOut } from "@/domains/auth/mutations/use-sign-out";
import type { SubscriptionTier } from "@/domains/auth/schemas/user-profile";
import { resolveSubscriptionTier } from "@/domains/auth/subscription-tier";
import type { PublicUser } from "@/domains/auth/types/public-user";
import {
  canAccessPricing,
  canSubscribe,
} from "@/domains/auth/user-role";
import { useCreateCheckoutSession } from "@/domains/billing/mutations/use-create-checkout-session";
import { useCreatePortalSession } from "@/domains/billing/mutations/use-create-portal-session";
import type { BillingPeriod } from "@/domains/billing/types";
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

type UserAccountMenuDropdownProps = Readonly<{
  user: PublicUser;
  trigger: React.ReactNode;
  align?: "start" | "center" | "end";
  side?: "top" | "right" | "bottom" | "left";
  /** When false, omits sign-out (e.g. public business page chrome). Default true. */
  showLogOut?: boolean;
  onAfterSignOut?: () => void;
  /** Called when a menu item is selected (e.g. close mobile nav sheet). */
  onNavigate?: () => void;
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

export function UserAccountMenuDropdown({
  user,
  trigger,
  align = "end",
  side,
  showLogOut = true,
  onAfterSignOut,
  onNavigate,
}: UserAccountMenuDropdownProps) {
  const t = useTranslations("dashboard.layout");
  const tHelp = useTranslations("help.menu");
  const tCommon = useTranslations("common");
  const tProfile = useTranslations("dashboard.profile");
  const tPlans = useTranslations("dashboard.profile.plans");
  const locale = useLocale() as "en" | "ru";
  const router = useRouter();
  const pathname = usePathname();
  const signOut = useSignOut();
  const checkout = useCreateCheckoutSession();
  const portal = useCreatePortalSession();

  const [menuOpen, setMenuOpen] = React.useState(false);
  const [helpSubOpen, setHelpSubOpen] = React.useState(false);
  const helpSubCloseTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const [plansOpen, setPlansOpen] = React.useState(false);
  const [pendingTier, setPendingTier] = React.useState<SubscriptionTier | null>(
    null,
  );

  const tier = resolveSubscriptionTier(user);
  const allowSubscribe = canSubscribe(user);
  const showPricingLink = canAccessPricing(user);

  const displayName =
    getProfileDisplayName(user) || t("userMenu.unnamedAccount");
  const accountEmail = user.email?.trim() ?? "";

  const upgradeTier = nextSubscriptionTier(tier);
  const planActionLabel = upgradeTier
    ? t("userMenu.upgradeTo", {
        plan: tPlans(`tiers.${upgradeTier}.name` as Parameters<typeof tPlans>[0]),
      })
    : t("userMenu.changePlan");

  function closeMenu() {
    setMenuOpen(false);
    if (onNavigate) {
      window.setTimeout(onNavigate, 0);
    }
  }

  const isInsideMobileSheet = onNavigate != null;
  // Mobile sheet: stack Help links above the trigger. Desktop: Radix sub opens to the right.
  const useTopHelpSubmenu = isInsideMobileSheet;
  const isHelpSectionActive = isUserMenuLinkActive(pathname, "/help");

  function handleMenuOpenChange(open: boolean) {
    setMenuOpen(open);
    if (!open) {
      setHelpSubOpen(false);
    }
  }

  React.useEffect(
    () => () => {
      if (helpSubCloseTimerRef.current) {
        clearTimeout(helpSubCloseTimerRef.current);
      }
    },
    [],
  );

  function openHelpSubmenu() {
    if (helpSubCloseTimerRef.current) {
      clearTimeout(helpSubCloseTimerRef.current);
      helpSubCloseTimerRef.current = null;
    }
    setHelpSubOpen(true);
  }

  function scheduleCloseHelpSubmenu() {
    if (helpSubCloseTimerRef.current) {
      clearTimeout(helpSubCloseTimerRef.current);
    }
    helpSubCloseTimerRef.current = setTimeout(() => {
      setHelpSubOpen(false);
      helpSubCloseTimerRef.current = null;
    }, 120);
  }

  const helpLinkItems = (
    <>
      <DropdownMenuItem
        asChild
        className={userMenuItemClass(isUserMenuLinkActive(pathname, "/help/faq"))}
        onSelect={closeMenu}
      >
        <Link href="/help/faq" prefetch={false}>
          <BookOpen className="size-4" />
          {tHelp("faq")}
        </Link>
      </DropdownMenuItem>
      <DropdownMenuItem
        asChild
        className={userMenuItemClass(isUserMenuLinkActive(pathname, "/help/contact"))}
        onSelect={closeMenu}
      >
        <Link href="/help/contact" prefetch={false}>
          <MessageCircle className="size-4" />
          {tHelp("contact")}
        </Link>
      </DropdownMenuItem>
    </>
  );

  function handlePlansOpenChange(open: boolean) {
    setPlansOpen(open);
    if (open) closeMenu();
    if (!open) setPendingTier(null);
  }

  function openPlansDialog() {
    closeMenu();
    setPlansOpen(true);
  }

  function redirectToPaymentProvider(url: string) {
    window.location.assign(url);
  }

  function handleSelectPlanTier(
    selectedTier: SubscriptionTier,
    billingPeriod: BillingPeriod,
  ) {
    if (!allowSubscribe) {
      toast.error(tProfile("subscriptionClientOnly"));
      return;
    }
    if (selectedTier === tier) return;
    setPendingTier(selectedTier);
    if (selectedTier === "pro") {
      checkout.mutate(
        { period: billingPeriod, locale },
        {
          onSuccess: redirectToPaymentProvider,
          onError: (err) => {
            toast.error(
              err instanceof Error ? err.message : tProfile("saveError"),
            );
            setPendingTier(null);
          },
        },
      );
      return;
    }

    portal.mutate(
      { locale },
      {
        onSuccess: redirectToPaymentProvider,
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
      <DropdownMenu
        open={menuOpen}
        onOpenChange={handleMenuOpenChange}
        modal={!isInsideMobileSheet}
      >
        <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
        <DropdownMenuContent
          side={side}
          align={align}
          collisionPadding={16}
          className="w-64 overflow-visible rounded-xl border-neutral-200 p-0 shadow-lg"
          onCloseAutoFocus={
            isInsideMobileSheet ? (event) => event.preventDefault() : undefined
          }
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
                className="mt-3 w-full gap-2"
                onPointerDown={(e) => e.preventDefault()}
                onClick={openPlansDialog}
              >
                <Sparkles className="size-4 shrink-0" aria-hidden />
                {planActionLabel}
              </Button>
            ) : null}
          </div>
          <DropdownMenuSeparator className="m-0 bg-neutral-200" />
          <div className="overflow-visible p-1">
            <DropdownMenuItem
              asChild
              className={userMenuItemClass(isUserMenuLinkActive(pathname, "/profile"))}
              onSelect={closeMenu}
            >
              <Link href="/profile" prefetch={false}>
                <User className="size-4" />
                {t("profile")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              asChild
              className={userMenuItemClass(isUserMenuLinkActive(pathname, "/settings"))}
              onSelect={closeMenu}
            >
              <Link href="/settings" prefetch={false}>
                <Settings className="size-4" />
                {t("settings")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              asChild
              className={userMenuItemClass(isUserMenuLinkActive(pathname, "/about"))}
              onSelect={closeMenu}
            >
              <Link href="/about" prefetch={false}>
                <Info className="size-4" />
                {tCommon("nav.about")}
              </Link>
            </DropdownMenuItem>
            {showPricingLink ? (
              <DropdownMenuItem
                asChild
                className={userMenuItemClass(isUserMenuLinkActive(pathname, "/pricing"))}
                onSelect={closeMenu}
              >
                <Link href="/pricing" prefetch={false}>
                  <CreditCard className="size-4" />
                  {tCommon("nav.pricing")}
                </Link>
              </DropdownMenuItem>
            ) : null}
            {useTopHelpSubmenu ? (
              <div
                className="relative"
                onPointerEnter={openHelpSubmenu}
                onPointerLeave={scheduleCloseHelpSubmenu}
              >
                {helpSubOpen ? (
                  <div
                    className="absolute inset-x-0 bottom-full z-50 pb-1"
                    role="group"
                    aria-label={tHelp("help")}
                  >
                    <div className="rounded-xl border border-neutral-200 bg-popover p-1 shadow-lg">
                      {helpLinkItems}
                    </div>
                  </div>
                ) : null}
                <DropdownMenuItem
                  className={userMenuSubTriggerClass(isHelpSectionActive)}
                  data-state={helpSubOpen ? "open" : "closed"}
                  onSelect={(event) => {
                    event.preventDefault();
                    setHelpSubOpen((open) => !open);
                  }}
                >
                  <CircleHelp className="size-4" />
                  {tHelp("help")}
                  <ChevronRight
                    className={cn(
                      "ml-auto size-4 transition-transform",
                      helpSubOpen && "-rotate-90",
                    )}
                    aria-hidden
                  />
                </DropdownMenuItem>
              </div>
            ) : (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger
                  className={userMenuSubTriggerClass(isHelpSectionActive)}
                >
                  <CircleHelp className="size-4" />
                  {tHelp("help")}
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="rounded-xl border-neutral-200">
                  {helpLinkItems}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            )}
          </div>
          {showLogOut ? (
            <>
              <DropdownMenuSeparator className="m-0 bg-neutral-200" />
              <div className="p-1">
                <DropdownMenuItem
                  className="dashboard-user-menu-item-destructive"
                  disabled={signOut.isPending}
                  onSelect={(e) => {
                    e.preventDefault();
                    closeMenu();
                    handleSignOut();
                  }}
                >
                  <LogOut className="size-4" />
                  {t("logOut")}
                </DropdownMenuItem>
              </div>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      {allowSubscribe ? (
        <ProfileSubscriptionPlansDialog
          open={plansOpen}
          onOpenChange={handlePlansOpenChange}
          currentTier={tier}
          onSelectTier={handleSelectPlanTier}
          isPending={checkout.isPending || portal.isPending}
          pendingTier={pendingTier}
        />
      ) : null}
    </>
  );
}
