import { queryOptions } from "@tanstack/react-query";

import { fetchAuthMe } from "@/domains/auth/queries/auth-fetchers";
import { authKeys } from "@/domains/auth/queries/keys";

export function meQueryOptions() {
  return queryOptions({
    queryKey: authKeys.currentUser(),
    queryFn: fetchAuthMe,
    staleTime: 30 * 1000,
  });
}
