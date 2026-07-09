"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { useAuthSnapshot } from "@/domains/auth/components/auth-snapshot-provider";
import { normalizeAuthMeCache } from "@/domains/auth/queries/auth-me-cache";
import { meQueryOptions } from "@/domains/auth/queries/me-query-options";
import type { PublicUser } from "@/domains/auth/types/public-user";

export function useCurrentUser() {
  const snapshot = useAuthSnapshot();
  const hydratedFromServer = snapshot != null;
  const options = useMemo(
    () => meQueryOptions(hydratedFromServer, snapshot?.user),
    [hydratedFromServer, snapshot?.user],
  );
  const query = useQuery(options);

  const cachedMe = normalizeAuthMeCache(query.data);
  const hasQueryData = cachedMe !== undefined;
  const hasSignedInSnapshot = hydratedFromServer && snapshot?.user != null;
  const hasKnownSession = hasQueryData || hasSignedInSnapshot;
  const data: PublicUser | null | undefined = hasQueryData
    ? cachedMe.user
    : hasSignedInSnapshot
      ? snapshot?.user
      : undefined;
  const needsPrivacyConsent = hasQueryData
    ? cachedMe.needsPrivacyConsent
    : false;

  return {
    ...query,
    data,
    needsPrivacyConsent,
    /** True only when session is still unknown (no RSC hint and no cache). */
    isSessionLoading: !hasKnownSession && query.isPending,
    isLoading: !hasKnownSession && query.isPending,
  };
}
