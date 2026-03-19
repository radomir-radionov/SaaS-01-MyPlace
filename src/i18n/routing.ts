import {defineRouting} from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "ru"],
  defaultLocale: "en",
  localePrefix: "always",
  /** Use `Accept-Language` to pick `en` vs `ru` when visiting unprefixed URLs. */
  localeDetection: true,
});
