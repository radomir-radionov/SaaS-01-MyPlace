import {getRequestConfig} from "next-intl/server";
import {routing} from "./routing";
import {mergeMessages} from "./merge-messages";

const namespaces = [
  "common",
  "home",
  "pricing",
  "dashboard",
  "Auth",
  "features",
  "notFound",
  "business",
] as const;

/**
 * Load English messages (source of truth). Other locales merge on top so missing keys fall back to English.
 */
async function loadEnMessages() {
  return {
    common: (await import("../messages/en/common.json")).default,
    home: (await import("../messages/en/home.json")).default,
    pricing: (await import("../messages/en/pricing.json")).default,
    dashboard: (await import("../messages/en/dashboard.json")).default,
    Auth: (await import("../messages/en/auth.json")).default,
    features: (await import("../messages/en/features.json")).default,
    notFound: (await import("../messages/en/notFound.json")).default,
    business: (await import("../messages/en/business.json")).default,
  };
}

type EnMessages = Awaited<ReturnType<typeof loadEnMessages>>;
type SupportedLocale = (typeof routing.locales)[number];

async function getMessagesForLocale(locale: SupportedLocale): Promise<EnMessages> {
  const en = await loadEnMessages();
  if (locale === "en") return en;

  const ruRaw = {
    common: (await import("../messages/ru/common.json")).default,
    home: (await import("../messages/ru/home.json")).default,
    pricing: (await import("../messages/ru/pricing.json")).default,
    dashboard: (await import("../messages/ru/dashboard.json")).default,
    Auth: (await import("../messages/ru/auth.json")).default,
    features: (await import("../messages/ru/features.json")).default,
    notFound: (await import("../messages/ru/notFound.json")).default,
    business: (await import("../messages/ru/business.json")).default,
  };

  return {
    common: mergeMessages(en.common as Record<string, unknown>, ruRaw.common),
    home: mergeMessages(en.home as Record<string, unknown>, ruRaw.home),
    pricing: mergeMessages(en.pricing as Record<string, unknown>, ruRaw.pricing),
    dashboard: mergeMessages(en.dashboard as Record<string, unknown>, ruRaw.dashboard),
    Auth: mergeMessages(en.Auth as Record<string, unknown>, ruRaw.Auth),
    features: mergeMessages(en.features as Record<string, unknown>, ruRaw.features),
    notFound: mergeMessages(en.notFound as Record<string, unknown>, ruRaw.notFound),
    business: mergeMessages(en.business as Record<string, unknown>, ruRaw.business),
  } as EnMessages;
}

export default getRequestConfig(async ({requestLocale}) => {
  const requested = await requestLocale;

  const locale =
    requested && routing.locales.includes(requested as SupportedLocale)
      ? (requested as SupportedLocale)
      : (routing.defaultLocale as SupportedLocale);

  const messages = await getMessagesForLocale(locale);

  return {
    locale,
    messages,
    onError(error) {
      if (error.code === "MISSING_MESSAGE") {
        if (process.env.NODE_ENV === "development") {
          console.error("[next-intl] Missing translation:", error.message);
        }
      } else {
        console.error(error);
      }
    },
    getMessageFallback({namespace, key, error}) {
      if (error.code === "MISSING_MESSAGE") {
        // Should be rare after en+merge; visible hint in dev only
        return process.env.NODE_ENV === "development"
          ? `[${namespace}.${key}]`
          : "";
      }
      return "";
    },
  };
});

export type AppNamespace = (typeof namespaces)[number];
