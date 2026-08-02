"use client";

import { useMemo } from "react";

import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";
import { AboutMainContent } from "@/domains/marketing/components/about-main-content";
import { resolveAboutMemberPrimaryHref } from "@/domains/marketing/components/resolve-about-member-href";
import { MARKETING_PAGE_CLASS } from "@/domains/marketing/palette/palette-tokens";
import { cn } from "@/shared/lib/utils";

export function AboutPageContent() {
  const { data, isPending, isError } = useCurrentUser();
  const { ownedBusinesses } = useDashboardWorkspace();
  const authResolved = !isPending && !isError;
  const isAuthenticated = authResolved && data != null;

  const memberPrimaryHref = useMemo(
    () => resolveAboutMemberPrimaryHref(data ?? null, ownedBusinesses.length),
    [data, ownedBusinesses.length],
  );

  return (
    <div className={cn(MARKETING_PAGE_CLASS, "flex flex-col font-sans")}>
      <AboutMainContent
        isAuthenticated={isAuthenticated}
        memberPrimaryHref={memberPrimaryHref}
        compact
      />
    </div>
  );
}
