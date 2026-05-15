import type { UserRole } from "@/domains/auth/schemas/user-profile";

export type AboutAudience = "owner" | "client";

export const DEFAULT_ABOUT_AUDIENCE: AboutAudience = "client";

export type ResolveDefaultAboutAudienceOptions = Readonly<{
  hasOwnedBusinesses?: boolean;
}>;

/** Default About audience tab from user role and owned listings (guests → client). */
export function resolveDefaultAboutAudience(
  role: UserRole,
  options: ResolveDefaultAboutAudienceOptions = {},
): AboutAudience {
  if (role === "owner" || options.hasOwnedBusinesses) return "owner";
  return "client";
}

export const ABOUT_AUDIENCE_STORAGE_KEY = "myplace-about-audience";

/** Set when the user toggles the About audience control (persists across reloads). */
export const ABOUT_AUDIENCE_EXPLICIT_KEY = "myplace-about-audience-explicit";

const ABOUT_AUDIENCE_CHANGE_EVENT = "myplace-about-audience-change";

export function isAboutAudience(value: string | null): value is AboutAudience {
  return value === "owner" || value === "client";
}

function isExplicitAboutAudienceChoice(): boolean {
  return sessionStorage.getItem(ABOUT_AUDIENCE_EXPLICIT_KEY) === "1";
}

export function readStoredAboutAudience(
  defaultAudience: AboutAudience = DEFAULT_ABOUT_AUDIENCE,
): AboutAudience {
  if (typeof window === "undefined") return defaultAudience;
  const stored = sessionStorage.getItem(ABOUT_AUDIENCE_STORAGE_KEY);
  if (!isAboutAudience(stored)) return defaultAudience;
  if (
    defaultAudience === "owner" &&
    stored === "client" &&
    !isExplicitAboutAudienceChoice()
  ) {
    return "owner";
  }
  return stored;
}

export function subscribeAboutAudience(onStoreChange: () => void): () => void {
  const handler = () => onStoreChange();
  window.addEventListener(ABOUT_AUDIENCE_CHANGE_EVENT, handler);
  return () => window.removeEventListener(ABOUT_AUDIENCE_CHANGE_EVENT, handler);
}

export function setStoredAboutAudience(
  audience: AboutAudience,
  options: Readonly<{ explicit?: boolean }> = {},
): void {
  sessionStorage.setItem(ABOUT_AUDIENCE_STORAGE_KEY, audience);
  if (options.explicit) {
    sessionStorage.setItem(ABOUT_AUDIENCE_EXPLICIT_KEY, "1");
  }
  window.dispatchEvent(new Event(ABOUT_AUDIENCE_CHANGE_EVENT));
}

export function clearStoredAboutAudienceExplicit(): void {
  sessionStorage.removeItem(ABOUT_AUDIENCE_EXPLICIT_KEY);
}
