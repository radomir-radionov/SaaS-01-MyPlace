"use client";

import { useTranslations } from "next-intl";

import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { isBannedUser } from "@/domains/auth/user-role";

export function AccountBannedBanner() {
  const t = useTranslations("common");
  const { data: user, isSessionLoading } = useCurrentUser();

  if (isSessionLoading || !isBannedUser(user)) return null;

  return (
    <div
      role="status"
      className="border-b border-destructive/30 bg-destructive/10 px-3 py-2 text-center text-sm text-destructive sm:px-4"
    >
      {t("accountBanned")}
    </div>
  );
}
