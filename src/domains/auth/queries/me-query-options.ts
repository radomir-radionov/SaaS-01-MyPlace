import { queryOptions } from "@tanstack/react-query";

import { fetchAuthMe } from "@/domains/auth/queries/auth-fetchers";
import { authKeys } from "@/domains/auth/queries/keys";
import type { ServerAuthSnapshot } from "@/domains/auth/types/server-auth-snapshot";

export function meQueryOptions(snapshot?: ServerAuthSnapshot) {
  const hydratedFromServer = snapshot != null;
  return queryOptions({
    queryKey: authKeys.currentUser(),
    queryFn: fetchAuthMe,
    staleTime: 30 * 1000,
    // One failed /me (e.g. dev compile glitch) must not fan out into 4 network calls.
    retry: false,
    // RSC already resolved the session; remounting the navbar would otherwise
    // refetch `/api/auth/me` for guests (`initialData: null` is still "success").
    refetchOnMount: hydratedFromServer ? false : true,
    ...(snapshot
      ? {
          initialData: snapshot.user,
          initialDataUpdatedAt: snapshot.resolvedAtMs,
        }
      : {}),
  });
}
