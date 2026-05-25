"use client";

import { LogIn } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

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

export function BusinessPublicHeaderAccount({
  className,
}: BusinessPublicHeaderAccountProps) {
  const t = useTranslations("business.header");
  const tLayout = useTranslations("dashboard.layout");
  const locale = useLocale();
  const pathname = usePathname();
  const { data: user, isLoading } = useCurrentUser();

  const nextPath = sanitizeNextPath(pathname, locale);
  const signInHref = nextPath
    ? `/sign-in?next=${encodeURIComponent(nextPath)}`
    : "/sign-in";

  if (isLoading) {
    return (
      <div
        className={cn("size-10 shrink-0 rounded-full bg-neutral-100", className)}
        aria-hidden
      />
    );
  }

  if (!user) {
    return (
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
