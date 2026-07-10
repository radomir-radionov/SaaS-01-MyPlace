/** True when the browser should render / require a Turnstile token. */
export function isTurnstileClientEnabled(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim());
}
