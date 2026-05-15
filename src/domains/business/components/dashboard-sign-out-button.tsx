"use client";

import type { ComponentProps } from "react";
import { useRouter } from "@/shared/i18n/navigation";
import { Button } from "@/shared/components/ui/button";
import { useSignOut } from "@/domains/auth/mutations/use-sign-out";
import { LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/shared/lib/utils";

type DashboardSignOutButtonProps = Readonly<{
  className?: string;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
  collapsed?: boolean;
  /** Runs after sign-out succeeds, before redirect (e.g. close mobile menu). */
  onAfterSignOut?: () => void;
}>;

export function DashboardSignOutButton({
  className,
  variant = "ghost",
  size,
  collapsed = false,
  onAfterSignOut,
}: DashboardSignOutButtonProps) {
  const t = useTranslations("dashboard");
  const router = useRouter();
  const signOut = useSignOut();

  const label = t("layout.logOut");

  return (
    <Button
      type="button"
      variant={variant}
      size={collapsed ? "icon" : size}
      className={cn(
        collapsed && "size-9 shrink-0",
        className,
      )}
      disabled={signOut.isPending}
      aria-label={label}
      title={collapsed ? label : undefined}
      onClick={() =>
        signOut.mutate(undefined, {
          onSuccess: () => {
            onAfterSignOut?.();
            router.replace("/");
            router.refresh();
          },
        })
      }
    >
      <LogOut className={cn("size-5", !collapsed && "mr-3")} />
      {!collapsed ? label : null}
    </Button>
  );
}
