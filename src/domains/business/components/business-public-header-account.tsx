"use client";

import { LogIn } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";

import { ProfileAvatar } from "@/domains/auth/components/profile-avatar";
import { UserAccountMenuDropdown } from "@/domains/auth/components/user-account-menu-dropdown";
import { getProfileDisplayName } from "@/domains/auth/profile-display";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { Button } from "@/shared/components/ui/button";
import { Link, usePathname } from "@/shared/i18n/navigation";
import { sanitizeNextPath } from "@/shared/i18n/auth-paths";
import { cn } from "@/shared/lib/utils";

type BusinessPublicHeaderAccountProps = Readonly<{
  className?: string;
}>;

const subscribeToHydration = () => () => {};
const getClientHydrationSnapshot = () => true;
const getServerHydrationSnapshot = () => false;

/**
 * Public business pages are ISR-cached as a guest shell. Auth chrome must not
 * mount Radix menus during SSR/hydration or useId paths drift for the whole page.
 */
export function BusinessPublicHeaderAccount({
  className,
}: BusinessPublicHeaderAccountProps) {
  const t = useTranslations("business.header");
  const tLayout = useTranslations("dashboard.layout");
  const locale = useLocale();
  const pathname = usePathname();
  const { data: user } = useCurrentUser();
  const hasHydrated = useSyncExternalStore(
    subscribeToHydration,
    getClientHydrationSnapshot,
    getServerHydrationSnapshot,
  );

  const nextPath = sanitizeNextPath(pathname, locale);
  const signInHref = nextPath
    ? `/sign-in?next=${encodeURIComponent(nextPath)}`
    : "/sign-in";

  const guestSignIn = (
    <Button
      variant="ghost"
      size="icon"
      className={cn(
        "business-btn-secondary size-10 shrink-0 !p-0",
        className,
      )}
      asChild
      aria-label={t("signIn")}
      title={t("signIn")}
    >
      <Link href={signInHref}>
        <LogIn className="size-4" aria-hidden />
      </Link>
    </Button>
  );

  // Match the ISR guest shell through hydration, then reveal session UI.
  if (!hasHydrated || !user) {
    return guestSignIn;
  }

  const displayName =
    getProfileDisplayName(user) || tLayout("userMenu.unnamedAccount");

  return (
    <UserAccountMenuDropdown
      user={user}
      align="end"
      showLogOut={false}
      trigger={
        <button
          type="button"
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2",
            className,
          )}
          aria-label={t("openAccountMenu")}
          title={displayName}
        >
          <ProfileAvatar user={user} className="size-10" />
        </button>
      }
    />
  );
}
