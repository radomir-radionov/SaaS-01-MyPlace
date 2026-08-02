import {defineRouting} from "next-intl/routing";

export const routing = defineRouting({
  locales: ["ru", "en"],
  defaultLocale: "ru",
  localePrefix: "as-needed",
  /**
   * Middleware uses `Accept-Language` (after `withStrictAcceptLanguage` normalizes it to `ru` or `en`).
   * Cookie `NEXT_LOCALE` still wins when set (e.g. language switcher).
   */
  localeDetection: true,
});
