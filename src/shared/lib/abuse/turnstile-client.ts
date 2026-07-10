import { HUMAN_SESSION_UI_COOKIE } from "@/shared/lib/abuse/human-session-constants";

/**
 * True when the browser should render / require a Turnstile token.
 * Mirrors server `shouldEnforceTurnstile`: off in local/dev unless explicitly enabled,
 * so Cypress and local forms stay usable when widget keys are present for UI testing.
 */
export function isTurnstileClientEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_TURNSTILE_ENABLED === "false") return false;
  if (process.env.NEXT_PUBLIC_TURNSTILE_ENABLED === "true") {
    return Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim());
  }
  if (process.env.NODE_ENV !== "production") return false;
  return Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim());
}

/** True when a prior Turnstile success still covers this browser (UI cookie). */
export function hasHumanSessionUiCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split("; ")
    .some((part) => part.startsWith(`${HUMAN_SESSION_UI_COOKIE}=`));
}

/**
 * Whether the current form should show/require the widget.
 * After one success, other forms skip for the human-session TTL.
 */
export function shouldShowTurnstileWidget(): boolean {
  return isTurnstileClientEnabled() && !hasHumanSessionUiCookie();
}
