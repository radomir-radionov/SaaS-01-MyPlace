import { getSiteUrl } from "@/shared/lib/site-url";
import { withLocalePrefix } from "@/shared/i18n/auth-paths";

export function buildHomeWebSiteJsonLd(locale: string): Record<string, unknown> {
  const base = getSiteUrl().replace(/\/$/, "");
  const homePath = withLocalePrefix(locale, "/");

  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "MyPlace",
    url: `${base}${homePath === "/" ? "" : homePath}`,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${base}${homePath === "/" ? "" : homePath}?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}
