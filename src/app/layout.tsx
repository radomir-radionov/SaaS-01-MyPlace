import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";
import Script from "next/script";
import { QueryProvider } from "@/shared/lib/query/query-provider";
import { Toaster } from "@/shared/components/ui/sonner";
import { getLocale } from "next-intl/server";
import { getGaMeasurementId } from "@/domains/marketing/lib/google-analytics-config";
import { DEFAULT_OG_IMAGE_PATH } from "@/shared/lib/seo/constants";
import { getMetadataSiteUrl, joinSitePath } from "@/shared/lib/site-url";
import "./globals.css";

const interLatin = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const interCyrillic = Inter({
  subsets: ["cyrillic"],
  variable: "--font-inter",
  display: "swap",
});
/**
 * Heading font — Manrope (Latin + Cyrillic). Outfit had no Cyrillic, so RU
 * headings fell back to Inter. Not preloaded so it stays off the LCP path.
 */
const manropeLatin = Manrope({
  subsets: ["latin"],
  variable: "--font-heading",
  weight: ["600", "700"],
  display: "optional",
  preload: false,
});
const manropeCyrillic = Manrope({
  subsets: ["latin", "cyrillic"],
  variable: "--font-heading",
  weight: ["600", "700"],
  display: "optional",
  preload: false,
});

const defaultTitle = "MyPlace - Simple Pages for Services and Products";
const defaultDescription =
  "Give every seller one clean page with their main info, services, and products—easy to share, easy to understand.";

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = await getMetadataSiteUrl();

  return {
    metadataBase: new URL(joinSitePath(siteUrl, "/")),
    title: defaultTitle,
    description: defaultDescription,
    openGraph: {
      title: defaultTitle,
      description: defaultDescription,
      type: "website",
      images: [{ url: DEFAULT_OG_IMAGE_PATH, alt: "MyPlace" }],
    },
    twitter: {
      card: "summary_large_image",
      title: defaultTitle,
      description: defaultDescription,
      images: [DEFAULT_OG_IMAGE_PATH],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const inter = locale === "ru" ? interCyrillic : interLatin;
  const heading = locale === "ru" ? manropeCyrillic : manropeLatin;
  const gaMeasurementId = getGaMeasurementId();

  return (
    <html lang={locale} className={`${inter.variable} ${heading.variable}`}>
      <body>
        {gaMeasurementId ? (
          <Script id="ga-consent-default" strategy="beforeInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('consent', 'default', {
                'analytics_storage': 'denied',
                'ad_storage': 'denied',
                'ad_user_data': 'denied',
                'ad_personalization': 'denied',
                'wait_for_update': 500
              });
            `}
          </Script>
        ) : null}
        {gaMeasurementId ? (
          <>
            <Script
              id="ga-loader"
              src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
              strategy="afterInteractive"
            />
            <Script id="ga-config" strategy="afterInteractive">
              {`
                gtag('js', new Date());
                gtag('config', '${gaMeasurementId}');
              `}
            </Script>
          </>
        ) : null}
        <QueryProvider>
          <div className="mx-auto min-h-screen w-full max-w-app">
            {children}
          </div>
          <Toaster />
        </QueryProvider>
      </body>
    </html>
  );
}
