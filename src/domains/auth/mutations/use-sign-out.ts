"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";

import { toAuthMeCacheValue } from "@/domains/auth/queries/auth-me-cache";
import { authKeys } from "@/domains/auth/queries/keys";
import { clearUserScopedQueryCache } from "@/domains/auth/queries/user-scoped-query-cache";
import { broadcastAuthSignedOut } from "@/domains/auth/lib/auth-session-broadcast";
import { withLocalePrefix } from "@/shared/i18n/auth-paths";
import { fetchAPI } from "@/shared/lib/api/fetch-api";

type UseSignOutOptions = Readonly<{
  /**
   * App path (no locale prefix) to open after a successful sign-out.
   * Defaults to home (`/`). Pass `null` to skip navigation (caller handles it).
   */
  redirectTo?: string | null;
}>;

/**
 * Clears the session via `POST /api/auth/sign-out`, then navigates away.
 *
 * Hard-navigates by default so we never `refresh()` a protected route as a
 * guest (proxy would send `/profile` etc. to sign-in).
 */
export function useSignOut(options?: UseSignOutOptions) {
  const queryClient = useQueryClient();
  const locale = useLocale();
  const redirectTo = options?.redirectTo === undefined ? "/" : options.redirectTo;

  return useMutation({
    mutationFn: async () => {
      await fetchAPI("/auth/sign-out", {
        method: "POST",
      });
    },
    onSettled: () => {
      clearUserScopedQueryCache(queryClient);
      queryClient.setQueryData(
        authKeys.currentUser(),
        toAuthMeCacheValue(null),
      );
      broadcastAuthSignedOut();
      void queryClient.cancelQueries({ queryKey: authKeys.currentUser() });
    },
    onSuccess: () => {
      if (redirectTo == null) return;
      window.location.assign(withLocalePrefix(locale, redirectTo));
    },
  });
}
