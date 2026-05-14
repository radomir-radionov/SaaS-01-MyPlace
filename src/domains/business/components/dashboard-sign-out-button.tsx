"use client";

import type { ComponentProps } from "react";
import { useRouter } from "@/shared/i18n/navigation";
import { Button } from "@/shared/components/ui/button";
import { useSignOut } from "@/domains/auth/mutations/use-sign-out";
import { LogOut } from "lucide-react";
import { useTranslations } from "next-intl";

type DashboardSignOutButtonProps = Readonly<{
  className?: string;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
  /** Runs after sign-out succeeds, before redirect (e.g. close mobile menu). */
  onAfterSignOut?: () => void;
}>;

export function DashboardSignOutButton({
  className,
  variant = "ghost",
  size,
  onAfterSignOut,
}: DashboardSignOutButtonProps) {
  const t = useTranslations("dashboard");
  const router = useRouter();
  const signOut = useSignOut();

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      disabled={signOut.isPending}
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
      <LogOut className="mr-3 size-5" />
      {t("layout.logOut")}
    </Button>
  );
}
