import type { QueryClient } from "@tanstack/react-query";

import { toAuthMeCacheValue } from "@/domains/auth/queries/auth-me-cache";
import { authKeys } from "@/domains/auth/queries/keys";
import {
  clearUserScopedQueryCache,
  invalidatePublicCatalogQueryCache,
} from "@/domains/auth/queries/user-scoped-query-cache";
import {
  isProtectedPath,
  parseLocalePathname,
  withLocalePrefix,
} from "@/shared/i18n/auth-paths";

/** Debounced refresh — avoids parallel /me calls when several tabs wake at once. */
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
const REFRESH_DEBOUNCE_MS = 200;

export function scheduleAuthSessionCacheRefresh(queryClient: QueryClient): void {
  if (refreshTimer != null) {
    clearTimeout(refreshTimer);
  }
  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    refreshAuthSessionCache(queryClient);
  }, REFRESH_DEBOUNCE_MS);
}

/** Tab focus: refresh /me only — do not drop my-businesses (avoids workspace skeleton flash). */
export function scheduleAuthSessionVisibilityRefresh(
  queryClient: QueryClient,
): void {
  if (refreshTimer != null) {
    clearTimeout(refreshTimer);
  }
  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    void queryClient.invalidateQueries({ queryKey: authKeys.currentUser() });
  }, REFRESH_DEBOUNCE_MS);
}

export function refreshAuthSessionCache(queryClient: QueryClient): void {
  clearUserScopedQueryCache(queryClient);
  invalidatePublicCatalogQueryCache(queryClient);
  void queryClient.invalidateQueries({ queryKey: authKeys.currentUser() });
}

export function applyRemoteSignedOut(queryClient: QueryClient): void {
  clearUserScopedQueryCache(queryClient);
  invalidatePublicCatalogQueryCache(queryClient);
  queryClient.setQueryData(authKeys.currentUser(), toAuthMeCacheValue(null));
  void queryClient.cancelQueries({ queryKey: authKeys.currentUser() });

  if (typeof window === "undefined") return;
  const { locale, pathWithoutLocale } = parseLocalePathname(
    window.location.pathname,
  );
  if (isProtectedPath(pathWithoutLocale)) {
    window.location.assign(withLocalePrefix(locale, "/sign-in"));
  }
}
