type HistoryBackRouter = Readonly<{
  back: () => void;
  push: (href: string) => void;
}>;

/** True when the session has a same-origin page to return to. */
export function canUseBrowserBack(): boolean {
  if (typeof window === "undefined") return false;

  const historyIndex = window.history.state?.idx;
  if (typeof historyIndex === "number") {
    return historyIndex > 0;
  }

  const { referrer } = document;
  if (!referrer) return false;

  try {
    return new URL(referrer).origin === window.location.origin;
  } catch {
    return false;
  }
}

/** Prefer browser history; fall back to a safe in-app route when there is no prior page. */
export function navigateBack(
  router: HistoryBackRouter,
  fallbackHref = "/",
): void {
  if (canUseBrowserBack()) {
    router.back();
  } else {
    router.push(fallbackHref);
  }
}
