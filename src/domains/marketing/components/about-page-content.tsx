"use client";

import { useEffect, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { resolveUserRoleFromPublicUser } from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";
import {
  ABOUT_AUDIENCE_EXPLICIT_KEY,
  ABOUT_AUDIENCE_STORAGE_KEY,
  type AboutAudience,
  clearStoredAboutAudienceExplicit,
  readStoredAboutAudience,
  resolveDefaultAboutAudience,
  setStoredAboutAudience,
  subscribeAboutAudience,
} from "@/domains/marketing/components/about-audience";
import { AboutAudiencePicker } from "@/domains/marketing/components/about-audience-picker";
import { AboutClientContent } from "@/domains/marketing/components/about-client-content";
import { AboutOwnerContent } from "@/domains/marketing/components/about-owner-content";

export function AboutPageContent() {
  const { data, isPending, isError } = useCurrentUser();
  const { ownedBusinesses, isLoading: workspaceLoading } =
    useDashboardWorkspace();
  const isAuthenticated = !isPending && !isError && data != null;
  const role = resolveUserRoleFromPublicUser(data);
  const defaultAudience = resolveDefaultAboutAudience(role, {
    hasOwnedBusinesses: ownedBusinesses.length > 0,
  });
  const isClientAccount =
    role === "client" && ownedBusinesses.length === 0;

  const audience = useSyncExternalStore(
    subscribeAboutAudience,
    () => readStoredAboutAudience(defaultAudience),
    () => defaultAudience,
  );

  useEffect(() => {
    if (isPending || workspaceLoading) return;

    if (isClientAccount) {
      clearStoredAboutAudienceExplicit();
      setStoredAboutAudience("client");
      return;
    }

    if (defaultAudience !== "owner") return;

    const stored = sessionStorage.getItem(ABOUT_AUDIENCE_STORAGE_KEY);
    const explicit =
      sessionStorage.getItem(ABOUT_AUDIENCE_EXPLICIT_KEY) === "1";
    if (!explicit && stored !== "owner") {
      setStoredAboutAudience("owner");
    }
  }, [isPending, workspaceLoading, isClientAccount, defaultAudience]);

  const handleAudienceChange = (next: AboutAudience) => {
    setStoredAboutAudience(next, { explicit: true });
  };

  return (
    <div className="-mx-2 flex flex-col font-sans sm:-mx-4">
      <section className="border-b bg-background/80 pb-6 pt-4 md:pt-6">
        <div className="px-0 sm:px-2">
          <AboutAudiencePicker value={audience} onChange={handleAudienceChange} />
        </div>
      </section>

      <AnimatePresence mode="wait">
        <motion.div
          key={audience}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
        >
          {audience === "owner" ? (
            <AboutOwnerContent isAuthenticated={isAuthenticated} />
          ) : (
            <AboutClientContent isAuthenticated={isAuthenticated} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
