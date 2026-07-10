/** Shared cookie names / TTL — safe for client and server bundles. */

/** HttpOnly signed proof that Turnstile already passed this browser. */
export const HUMAN_SESSION_COOKIE = "mp_hv";
/** Readable flag so forms can hide the widget without an extra round-trip. */
export const HUMAN_SESSION_UI_COOKIE = "mp_hv_ui";

/** How long one successful Turnstile covers other forms (12 hours). */
export const HUMAN_SESSION_TTL_MS = 12 * 60 * 60 * 1_000;
