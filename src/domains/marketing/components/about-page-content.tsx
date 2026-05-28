"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { resolveUserRoleFromPublicUser } from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";
import {
  ABOUT_AUDIENCE_EXPLICIT_KEY,
  type AboutAudience,
  readStoredAboutAudience,
  resolveDefaultAboutAudience,
  setStoredAboutAudience,
  subscribeAboutAudience,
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
  const roleAudience = resolveDefaultAboutAudience(role, {
    hasOwnedBusinesses: ownedBusinesses.length > 0,
  });

  const audience = useSyncExternalStore(
    subscribeAboutAudience,
    (): AboutAudience => readStoredAboutAudience(roleAudience),
    (): AboutAudience => roleAudience,
  );

  useEffect(() => {
    if (isPending) return;
    const explicit =
      sessionStorage.getItem(ABOUT_AUDIENCE_EXPLICIT_KEY) === "1";
    if (!explicit) {
      setStoredAboutAudience(roleAudience);
    }
  }, [isPending, roleAudience]);

  const handleAudienceChange = (next: AboutAudience) => {
    setStoredAboutAudience(next, { explicit: true });
  };

  const memberPrimaryHref = useMemo(
    () =>
      resolveAboutMemberPrimaryHref(data ?? null, ownedBusinesses.length),
    [data, ownedBusinesses.length],
  );
  const isAuthenticated = authResolved && data != null;

  return (
    <div className={cn(MARKETING_PAGE_CLASS, "flex flex-col font-sans")}>
      <section className="border-b bg-background/80 pb-4 pt-2 md:pb-5 md:pt-3">
        <div>
          <AboutAudiencePicker value={audience} onChange={handleAudienceChange} />
        </div>
      </section>

      <AboutMissionStrip audience={audience} />

      <AnimatePresence mode="wait">
        <motion.div
          key={audience}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
        >
          {audience === "owner" ? (
            <AboutOwnerContent
              isAuthenticated={isAuthenticated}
              memberPrimaryHref={memberPrimaryHref}
              compact
            />
          ) : (
            <AboutClientContent isAuthenticated={isAuthenticated} compact />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
