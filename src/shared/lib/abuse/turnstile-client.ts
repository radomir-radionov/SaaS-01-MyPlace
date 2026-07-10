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
