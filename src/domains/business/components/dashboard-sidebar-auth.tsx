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

  if (collapsed) {
    return (
      <Button
        variant="ghost"
        size="icon"
        className={cn("size-9 shrink-0", className)}
        asChild
        aria-label={signInLabel}
        title={signInLabel}
      >
        <Link href="/sign-in">
          <LogIn className="size-5" />
        </Link>
      </Button>
    );
  }

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <Button variant="default" className="w-full justify-start" asChild>
        <Link href="/sign-in">
          <LogIn className="mr-3 size-5" />
          {signInLabel}
        </Link>
      </Button>
      <Button variant="outline" className="w-full justify-start" asChild>
        <Link href="/sign-up">
          <UserPlus className="mr-3 size-5" />
          {t("signUp")}
        </Link>
      </Button>
    </div>
  );
}
