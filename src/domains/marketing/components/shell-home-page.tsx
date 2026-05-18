"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { HomeCatalogSearchContent } from "@/domains/marketing/components/home-catalog-search-content";

export function ShellHomePage() {
  const t = useTranslations("dashboard");
  const { isLoading: sessionLoading } = useCurrentUser();

  if (sessionLoading) {
    return (
      <p className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
        <Loader2 className="size-6 animate-spin" aria-hidden />
        <span>{t("loading")}</span>
      </p>
    );
  }

  return <HomeCatalogSearchContent />;
}
