"use client";

import {GoogleAnalytics} from "@next/third-parties/google";

import {useCookieConsent} from "@/domains/marketing/lib/cookie-consent";
import {getGaMeasurementId} from "@/domains/marketing/lib/google-analytics";

export function ConsentGatedGoogleAnalytics() {
  const {consent} = useCookieConsent();
  const measurementId = getGaMeasurementId();

  if (!measurementId || consent?.categories.analytics !== true) {
    return null;
  }

  return <GoogleAnalytics gaId={measurementId} />;
}
