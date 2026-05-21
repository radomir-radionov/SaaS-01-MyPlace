"use client";

import { LogIn, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";

import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { DashboardSidebarUserMenu } from "@/domains/business/components/dashboard-sidebar-user-menu";
import { Button } from "@/shared/components/ui/button";
import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

type DashboardSidebarAuthProps = Readonly<{
  collapsed?: boolean;
  className?: string;
  onAfterSignOut?: () => void;
}>;

export function DashboardSidebarAuth({
  collapsed = false,
  className,
  onAfterSignOut,
}: DashboardSidebarAuthProps) {
  const t = useTranslations("dashboard.layout");
  const { data: user, isLoading } = useCurrentUser();

  if (isLoading) {
    return null;
  }

  if (user) {
    return (
      <DashboardSidebarUserMenu
        collapsed={collapsed}
        className={className}
        onAfterSignOut={onAfterSignOut}
      />
    );
  }

  const signInLabel = t("signIn");

  const signUpLabel = t("signUp");

  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-2", className)}>
      <Button
        variant="outline"
        className="h-9 w-full min-w-0 justify-start gap-0 overflow-hidden border-neutral-900 bg-neutral-900 px-3 text-white shadow-none hover:bg-neutral-800 hover:text-white"
        asChild
        aria-label={collapsed ? signInLabel : undefined}
        title={collapsed ? signInLabel : undefined}
      >
        <Link href="/sign-in">
          <LogIn className="size-5 shrink-0" />
          <span
            className={cn(
              "truncate text-left transition-[margin,opacity,width] duration-200 ease-out",
              collapsed
                ? "pointer-events-none ml-0 w-0 overflow-hidden opacity-0"
                : "ml-3 min-w-0 flex-1 opacity-100",
            )}
          >
            {signInLabel}
          </span>
        </Link>
      </Button>
      <Button
        variant="outline"
        className="h-9 w-full min-w-0 justify-start gap-0 overflow-hidden px-3"
        asChild
        aria-label={collapsed ? signUpLabel : undefined}
        title={collapsed ? signUpLabel : undefined}
      >
        <Link href="/sign-up">
          <UserPlus className="size-5 shrink-0" />
          <span
            className={cn(
              "truncate text-left transition-[margin,opacity,width] duration-200 ease-out",
              collapsed
                ? "pointer-events-none ml-0 w-0 overflow-hidden opacity-0"
                : "ml-3 min-w-0 flex-1 opacity-100",
            )}
          >
            {signUpLabel}
          </span>
        </Link>
      </Button>
    </div>
  );
}
