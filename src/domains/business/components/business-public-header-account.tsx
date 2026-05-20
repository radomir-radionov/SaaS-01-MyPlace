"use client";

import { LogIn, LogOut, User } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { ProfileAvatar } from "@/domains/auth/components/profile-avatar";
import { getProfileDisplayName } from "@/domains/auth/profile-display";
import { useSignOut } from "@/domains/auth/mutations/use-sign-out";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { Link, usePathname, useRouter } from "@/shared/i18n/navigation";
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
  const router = useRouter();
  const { data: user, isLoading } = useCurrentUser();
  const signOut = useSignOut();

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

  function handleSignOut() {
    signOut.mutate(undefined, {
      onSuccess: () => {
        router.replace("/");
        router.refresh();
      },
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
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
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <div className="px-3 py-2">
          <p className="truncate text-sm font-semibold">{displayName}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="cursor-pointer">
          <Link href="/profile">
            <User className="size-4" />
            {tLayout("profile")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
          disabled={signOut.isPending}
          onSelect={(e) => {
            e.preventDefault();
            handleSignOut();
          }}
        >
          <LogOut className="size-4" />
          {tLayout("logOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
