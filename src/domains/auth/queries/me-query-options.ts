import { queryOptions } from "@tanstack/react-query";

import { fetchAuthMe } from "@/domains/auth/queries/auth-fetchers";
import { authKeys } from "@/domains/auth/queries/keys";

export function meQueryOptions(
  hydratedFromServer = false,
  seededUser?: unknown,
) {
  const skipRemountRefetch = hydratedFromServer && seededUser != null;

  return queryOptions({
    queryKey: authKeys.currentUser(),
    queryFn: fetchAuthMe,
    // Mutations update the cache directly; background /me is only for drift correction.
    staleTime: 5 * 60 * 1000,
    // One failed /me (e.g. dev compile glitch) must not fan out into 4 network calls.
    retry: false,
    // Keep the last known user during background refetches (errors throw instead of nulling).
    placeholderData: (previousData) => previousData,
    // Signed-in snapshots skip /me. Guest snapshots must always re-check: RSC can miss
    // cookies (e.g. Cypress cy.request login) while staleTime would block refetchOnMount:true.
    refetchOnMount: skipRemountRefetch ? false : "always",
  });
}
