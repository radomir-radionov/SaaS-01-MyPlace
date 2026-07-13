/** Dispatched after `replaceBrowserUrl` so client hooks can read the new query. */
export const URL_SYNC_EVENT = "myplace:url-sync";

/** Updates the URL without a Next.js navigation (avoids RSC refetch / Suspense remount). */
export function replaceBrowserUrl(query: string): void {
  if (typeof window === "undefined") return;
  const pathname = window.location.pathname;
  const nextUrl = query.length > 0 ? `${pathname}?${query}` : pathname;
  const currentUrl = `${window.location.pathname}${window.location.search}`;
  if (nextUrl === currentUrl) return;
  window.history.replaceState(window.history.state, "", nextUrl);
  window.dispatchEvent(new Event(URL_SYNC_EVENT));
}
