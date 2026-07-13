"use client";

import {sendGAEvent} from "@next/third-parties/google";

import {hasAnalyticsConsent} from "@/domains/marketing/lib/cookie-consent";

export function getGaMeasurementId(): string | null {
  const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  return measurementId ? measurementId : null;
}

export function isGoogleAnalyticsEnabled(): boolean {
  return getGaMeasurementId() !== null;
}

type GaEventParams = Record<string, string | number | boolean | undefined>;

export function trackGaEvent(eventName: string, params?: GaEventParams): void {
  if (!isGoogleAnalyticsEnabled() || !hasAnalyticsConsent()) return;
  if (params) {
    sendGAEvent("event", eventName, params);
    return;
  }
  sendGAEvent("event", eventName);
}
