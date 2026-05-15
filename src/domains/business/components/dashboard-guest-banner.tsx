"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";

import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { Button } from "@/shared/components/ui/button";

export function DashboardGuestBanner() {
  const t = useTranslations("dashboard.overview");
  const { data: user, isLoading } = useCurrentUser();

  if (isLoading || user) {
    return null;
  }

  return (
    <div
      className="max-w-3xl rounded-lg border bg-card px-4 py-3 text-sm"
      role="status"
    >
      <p className="font-medium">{t("guestBannerTitle")}</p>
      <p className="mt-1 text-muted-foreground">{t("guestBannerDescription")}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" asChild>
          <Link href="/sign-in">{t("guestBannerSignIn")}</Link>
        </Button>
        <Button size="sm" variant="outline" asChild>
          <Link href="/sign-up">{t("guestBannerSignUp")}</Link>
        </Button>
      </div>
    </div>
  );
}
