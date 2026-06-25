import { queryOptions } from "@tanstack/react-query";

import { fetchAuthMe } from "@/domains/auth/queries/auth-fetchers";
import { authKeys } from "@/domains/auth/queries/keys";

export function meQueryOptions(hydratedFromServer = false) {
  return queryOptions({
    queryKey: authKeys.currentUser(),
    queryFn: fetchAuthMe,
    // Mutations update the cache directly; background /me is only for drift correction.
    staleTime: 5 * 60 * 1000,
    // One failed /me (e.g. dev compile glitch) must not fan out into 4 network calls.
    retry: false,
    // Keep the last known user during background refetches (errors throw instead of nulling).
    placeholderData: (previousData) => previousData,
    // RSC seeds the cache before children render; skip an immediate duplicate /me.
    refetchOnMount: hydratedFromServer ? false : true,
  });
}
