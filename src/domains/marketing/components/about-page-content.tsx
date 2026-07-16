"use client";

import { useEffect, useMemo, useState } from "react";

import { resolveUserRoleFromPublicUser } from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";
import {
  type AboutAudience,
  resolveDefaultAboutAudience,
} from "@/domains/marketing/components/about-audience";
import { AboutAudiencePicker } from "@/domains/marketing/components/about-audience-picker";
import { AboutClientContent } from "@/domains/marketing/components/about-client-content";
import { AboutMissionStrip } from "@/domains/marketing/components/about-mission-strip";
import { AboutOwnerContent } from "@/domains/marketing/components/about-owner-content";
import { resolveAboutMemberPrimaryHref } from "@/domains/marketing/components/resolve-about-member-href";
import { MARKETING_PAGE_CLASS } from "@/domains/marketing/palette/palette-tokens";
import { cn } from "@/shared/lib/utils";

export function AboutPageContent() {
  const { data, isPending, isError } = useCurrentUser();
  const { ownedBusinesses } = useDashboardWorkspace();
  const authResolved = !isPending && !isError;
  const role = resolveUserRoleFromPublicUser(data);
  const roleAudience = resolveDefaultAboutAudience(role);
  const [audience, setAudience] = useState<AboutAudience>(roleAudience);

  useEffect(() => {
    if (isPending) return;
    setAudience(resolveDefaultAboutAudience(resolveUserRoleFromPublicUser(data)));
  }, [isPending, data]);

  const handleAudienceChange = (next: AboutAudience) => {
    setAudience(next);
  };

  const memberPrimaryHref = useMemo(
    () =>
      resolveAboutMemberPrimaryHref(data ?? null, ownedBusinesses.length),
    [data, ownedBusinesses.length],
  );
  const isAuthenticated = authResolved && data != null;

  return (
    <div className={cn(MARKETING_PAGE_CLASS, "flex flex-col font-sans")}>
      <section className="border-b bg-background/80 pb-3 pt-2 sm:pb-4 md:pb-5 md:pt-3">
        <div>
          <AboutAudiencePicker value={audience} onChange={handleAudienceChange} />
        </div>
      </section>

      <AboutMissionStrip audience={audience} />

      {audience === "owner" ? (
        <AboutOwnerContent
          isAuthenticated={isAuthenticated}
          memberPrimaryHref={memberPrimaryHref}
          compact
        />
      ) : (
        <AboutClientContent isAuthenticated={isAuthenticated} compact />
      )}
    </div>
  );
}
