import {getRequestConfig} from "next-intl/server";
import {routing} from "./routing";
import {mergeMessages} from "./merge-messages";

const namespaces = [
  "common",
  "home",
  "about",
  "advertise",
  "donation",
  "monetization",
  "pricing",
  "help",
  "dashboard",
  "Auth",
  "features",
  "notFound",
  "errorPage",
  "business",
  "cookieConsent",
  "custom",
  "privacy",
  "terms",
  "report",
] as const;

/**
 * Load English messages (source of truth). Other locales merge on top so missing keys fall back to English.
 * Imports run in parallel so dev cold-compile and locale switches stay responsive.
 */
async function loadEnMessages() {
  const [
    common,
    home,
    about,
    advertise,
    donation,
    monetization,
    pricing,
    help,
    dashboard,
    Auth,
    features,
    notFound,
    errorPage,
    business,
    cookieConsent,
    custom,
    privacy,
    terms,
    report,
  ] = await Promise.all([
    import("../messages/en/common.json").then((m) => m.default),
    import("../messages/en/home.json").then((m) => m.default),
    import("../messages/en/about.json").then((m) => m.default),
    import("../messages/en/advertise.json").then((m) => m.default),
    import("../messages/en/donation.json").then((m) => m.default),
    import("../messages/en/monetization.json").then((m) => m.default),
    import("../messages/en/pricing.json").then((m) => m.default),
    import("../messages/en/help.json").then((m) => m.default),
    import("../messages/en/dashboard.json").then((m) => m.default),
    import("../messages/en/auth.json").then((m) => m.default),
    import("../messages/en/features.json").then((m) => m.default),
    import("../messages/en/notFound.json").then((m) => m.default),
    import("../messages/en/errorPage.json").then((m) => m.default),
    import("../messages/en/business.json").then((m) => m.default),
    import("../messages/en/cookieConsent.json").then((m) => m.default),
    import("../messages/en/custom.json").then((m) => m.default),
    import("../messages/en/privacy.json").then((m) => m.default),
    import("../messages/en/terms.json").then((m) => m.default),
    import("../messages/en/report.json").then((m) => m.default),
  ]);

  return {
    common,
    home,
    about,
    advertise,
    donation,
    monetization,
    pricing,
    help,
    dashboard,
    Auth,
    features,
    notFound,
    errorPage,
    business,
    cookieConsent,
    custom,
    privacy,
    terms,
    report,
  };
}

type EnMessages = Awaited<ReturnType<typeof loadEnMessages>>;
type SupportedLocale = (typeof routing.locales)[number];

async function getMessagesForLocale(locale: SupportedLocale): Promise<EnMessages> {
  if (locale === "en") {
    return loadEnMessages();
  }

  const [
    en,
    common,
    home,
    about,
    advertise,
    donation,
    monetization,
    pricing,
    help,
    dashboard,
    Auth,
    features,
    notFound,
    errorPage,
    business,
    cookieConsent,
    custom,
    privacy,
    terms,
    report,
  ] = await Promise.all([
    loadEnMessages(),
    import("../messages/ru/common.json").then((m) => m.default),
    import("../messages/ru/home.json").then((m) => m.default),
    import("../messages/ru/about.json").then((m) => m.default),
    import("../messages/ru/advertise.json").then((m) => m.default),
    import("../messages/ru/donation.json").then((m) => m.default),
    import("../messages/ru/monetization.json").then((m) => m.default),
    import("../messages/ru/pricing.json").then((m) => m.default),
    import("../messages/ru/help.json").then((m) => m.default),
    import("../messages/ru/dashboard.json").then((m) => m.default),
    import("../messages/ru/auth.json").then((m) => m.default),
    import("../messages/ru/features.json").then((m) => m.default),
    import("../messages/ru/notFound.json").then((m) => m.default),
    import("../messages/ru/errorPage.json").then((m) => m.default),
    import("../messages/ru/business.json").then((m) => m.default),
    import("../messages/ru/cookieConsent.json").then((m) => m.default),
    import("../messages/ru/custom.json").then((m) => m.default),
    import("../messages/ru/privacy.json").then((m) => m.default),
    import("../messages/ru/terms.json").then((m) => m.default),
    import("../messages/ru/report.json").then((m) => m.default),
  ]);

  const ruRaw = {
    common,
    home,
    about,
    advertise,
    donation,
    monetization,
    pricing,
    help,
    dashboard,
    Auth,
    features,
    notFound,
    errorPage,
    business,
    cookieConsent,
    custom,
    privacy,
    terms,
    report,
  };

  return {
    common: mergeMessages(en.common as Record<string, unknown>, ruRaw.common),
    home: mergeMessages(en.home as Record<string, unknown>, ruRaw.home),
    about: mergeMessages(en.about as Record<string, unknown>, ruRaw.about),
    advertise: mergeMessages(en.advertise as Record<string, unknown>, ruRaw.advertise),
    donation: mergeMessages(en.donation as Record<string, unknown>, ruRaw.donation),
    monetization: mergeMessages(
      en.monetization as Record<string, unknown>,
      ruRaw.monetization,
    ),
    pricing: mergeMessages(en.pricing as Record<string, unknown>, ruRaw.pricing),
    help: mergeMessages(en.help as Record<string, unknown>, ruRaw.help),
    dashboard: mergeMessages(en.dashboard as Record<string, unknown>, ruRaw.dashboard),
    Auth: mergeMessages(en.Auth as Record<string, unknown>, ruRaw.Auth),
    features: mergeMessages(en.features as Record<string, unknown>, ruRaw.features),
    notFound: mergeMessages(en.notFound as Record<string, unknown>, ruRaw.notFound),
    errorPage: mergeMessages(en.errorPage as Record<string, unknown>, ruRaw.errorPage),
    business: mergeMessages(en.business as Record<string, unknown>, ruRaw.business),
    cookieConsent: mergeMessages(
      en.cookieConsent as Record<string, unknown>,
      ruRaw.cookieConsent,
    ),
    custom: mergeMessages(en.custom as Record<string, unknown>, ruRaw.custom),
    privacy: mergeMessages(en.privacy as Record<string, unknown>, ruRaw.privacy),
    terms: mergeMessages(en.terms as Record<string, unknown>, ruRaw.terms),
    report: mergeMessages(en.report as Record<string, unknown>, ruRaw.report),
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
