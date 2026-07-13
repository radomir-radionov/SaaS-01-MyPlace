"use client";

import {hasAnalyticsConsent} from "@/domains/marketing/lib/cookie-consent";
import {isGoogleAnalyticsEnabled} from "@/domains/marketing/lib/google-analytics-config";

type GaConsentState = {
  analytics: boolean;
  marketing: boolean;
};

type GaEventParams = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function updateGoogleAnalyticsConsent({
  analytics,
  marketing,
}: GaConsentState): void {
  if (!isGoogleAnalyticsEnabled()) return;

  const gtag = window.gtag;
  if (typeof gtag !== "function") return;

  gtag("consent", "update", {
    analytics_storage: analytics ? "granted" : "denied",
    ad_storage: marketing ? "granted" : "denied",
    ad_user_data: marketing ? "granted" : "denied",
    ad_personalization: marketing ? "granted" : "denied",
  });
}

export function trackGaEvent(eventName: string, params?: GaEventParams): void {
  if (!isGoogleAnalyticsEnabled() || !hasAnalyticsConsent()) return;

  const gtag = window.gtag;
  if (typeof gtag !== "function") return;

  if (params) {
    gtag("event", eventName, params);
    return;
  }

  gtag("event", eventName);
}
