"use client";

import {useEffect} from "react";

import {useCookieConsent} from "@/domains/marketing/lib/cookie-consent";
import {updateGoogleAnalyticsConsent} from "@/domains/marketing/lib/google-analytics";
import {isGoogleAnalyticsEnabled} from "@/domains/marketing/lib/google-analytics-config";

export function GoogleAnalyticsConsentSync() {
  const {consent} = useCookieConsent();

  useEffect(() => {
    if (!isGoogleAnalyticsEnabled()) return;

    updateGoogleAnalyticsConsent({
      analytics: consent?.categories.analytics === true,
      marketing: consent?.categories.marketing === true,
    });
  }, [consent]);

  return null;
}
