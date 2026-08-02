"use client";

import * as React from "react";
import {
  BookOpen,
  ChevronRight,
  CircleHelp,
  HandHeart,
  Info,
  LogOut,
  MessageCircle,
  Settings,
  User,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { ProfileAvatar } from "@/domains/auth/components/profile-avatar";
import { getProfileDisplayName } from "@/domains/auth/profile-display";
import { useSignOut } from "@/domains/auth/mutations/use-sign-out";
import type { PublicUser } from "@/domains/auth/types/public-user";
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
import { Link, usePathname } from "@/shared/i18n/navigation";
import { useHasHydrated } from "@/shared/lib/use-has-hydrated";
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
  const pathname = usePathname();
  const signOut = useSignOut();
  const hasHydrated = useHasHydrated();

  const [menuOpen, setMenuOpen] = React.useState(false);
  const [helpSubOpen, setHelpSubOpen] = React.useState(false);
  const helpSubCloseTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const displayName =
    getProfileDisplayName(user) || t("userMenu.unnamedAccount");
  const accountEmail = user.email?.trim() ?? "";

  function closeMenu() {
    setMenuOpen(false);
    if (onNavigate) {
      window.setTimeout(onNavigate, 0);
    }
  }

  const isInsideMobileSheet = onNavigate != null;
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

  function handleSignOut() {
    signOut.mutate(undefined, {
      onSuccess: () => {
        onAfterSignOut?.();
      },
    });
  }

  // Defer Radix until after hydration so useId attrs match SSR HTML.
  if (!hasHydrated) {
    return <>{trigger}</>;
  }

  return (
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
        className="w-72 overflow-visible rounded-xl border-border/80 p-0 shadow-lg"
        onCloseAutoFocus={
          isInsideMobileSheet ? (event) => event.preventDefault() : undefined
        }
      >
        <div className="flex items-center gap-3 border-b border-border/60 bg-muted/40 px-3 py-3">
          <ProfileAvatar user={user} className="size-11 shrink-0 ring-2 ring-background" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold leading-tight text-foreground">
              {displayName}
            </p>
            {accountEmail ? (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {accountEmail}
              </p>
            ) : null}
          </div>
        </div>
        <div className="overflow-visible p-1.5">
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
          <DropdownMenuSeparator className="my-1 bg-border/60" />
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
                  <div className="rounded-xl border border-border/80 bg-popover p-1 shadow-lg">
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
              <DropdownMenuSubContent className="rounded-xl border-border/80">
                {helpLinkItems}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          )}
          <DropdownMenuSeparator className="my-1 bg-border/60" />
          <DropdownMenuItem
            asChild
            className={userMenuItemClass(isUserMenuLinkActive(pathname, "/monetization"))}
            onSelect={closeMenu}
          >
            <Link href="/monetization#support" prefetch={false}>
              <HandHeart className="size-4 shrink-0" aria-hidden />
              {t("userMenu.donation")}
            </Link>
          </DropdownMenuItem>
        </div>
        {showLogOut ? (
          <div className="border-t border-border/60 bg-muted/30 p-1.5">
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
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
