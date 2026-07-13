"use client";

import {useSyncExternalStore} from "react";

import {createPersistedValueStore} from "@/shared/lib/create-persisted-value-store";

export const COOKIE_CONSENT_VERSION = 1;
export const COOKIE_CONSENT_STORAGE_KEY = "myplace-cookie-consent";
export const COOKIE_CONSENT_COOKIE_NAME = "myplace_cookie_consent";
export const COOKIE_CONSENT_PREFERENCES_EVENT = "myplace:open-cookie-preferences";

export type CookieConsentCategory = "necessary" | "analytics" | "marketing";
export type OptionalCookieConsentCategory = Exclude<
  CookieConsentCategory,
  "necessary"
>;

export type CookieConsentPayload = {
  version: typeof COOKIE_CONSENT_VERSION;
  updatedAt: string;
  categories: Record<CookieConsentCategory, boolean>;
};

const optionalCategories: readonly OptionalCookieConsentCategory[] = [
  "analytics",
  "marketing",
];

const consentStore = createPersistedValueStore(COOKIE_CONSENT_STORAGE_KEY);

function createConsentPayload(
  categories: Record<CookieConsentCategory, boolean>,
  updatedAt = new Date().toISOString(),
): CookieConsentPayload {
  return {
    version: COOKIE_CONSENT_VERSION,
    updatedAt,
    categories: {
      necessary: true,
      analytics: Boolean(categories.analytics),
      marketing: Boolean(categories.marketing),
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseCookieConsent(raw: string | null): CookieConsentPayload | null {
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!isRecord(parsed)) return null;
    if (parsed.version !== COOKIE_CONSENT_VERSION) return null;
    if (typeof parsed.updatedAt !== "string") return null;
    if (!isRecord(parsed.categories)) return null;

    return createConsentPayload(
      {
        necessary: true,
        analytics: parsed.categories.analytics === true,
        marketing: parsed.categories.marketing === true,
      },
      parsed.updatedAt,
    );
  } catch {
    return null;
  }
}

export function serializeCookieConsent(consent: CookieConsentPayload): string {
  return JSON.stringify(consent);
}

export function createAcceptAllCookieConsent(): CookieConsentPayload {
  return createConsentPayload({
    necessary: true,
    analytics: true,
    marketing: true,
  });
}

export function createRejectOptionalCookieConsent(): CookieConsentPayload {
  return createConsentPayload({
    necessary: true,
    analytics: false,
    marketing: false,
  });
}

export function createCustomCookieConsent(
  categories: Record<OptionalCookieConsentCategory, boolean>,
): CookieConsentPayload {
  return createConsentPayload({
    necessary: true,
    analytics: categories.analytics,
    marketing: categories.marketing,
  });
}

export function writeCookieConsentCookie(consent: CookieConsentPayload): void {
  if (typeof document === "undefined") return;

  const value = encodeURIComponent(serializeCookieConsent(consent));
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE_CONSENT_COOKIE_NAME}=${value}; Max-Age=31536000; Path=/; SameSite=Lax${secure}`;
}

export function saveCookieConsent(consent: CookieConsentPayload): void {
  consentStore.set(serializeCookieConsent(consent));
  writeCookieConsentCookie(consent);
}

export function openCookiePreferences(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(COOKIE_CONSENT_PREFERENCES_EVENT));
}

export function getOptionalCookieConsentCategories() {
  return optionalCategories;
}

export function getCookieConsent(): CookieConsentPayload | null {
  if (typeof window === "undefined") return null;
  return parseCookieConsent(consentStore.getSnapshot());
}

export function hasAnalyticsConsent(): boolean {
  return getCookieConsent()?.categories.analytics === true;
}

export function useCookieConsent() {
  const rawConsent = useSyncExternalStore(
    consentStore.subscribe,
    consentStore.getSnapshot,
    consentStore.getServerSnapshot,
  );
  const consent = parseCookieConsent(rawConsent);

  return {
    consent,
    hasStoredConsent: consent !== null,
    saveConsent: saveCookieConsent,
  };
}
