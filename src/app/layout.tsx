import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import { QueryProvider } from "@/shared/lib/query/query-provider";
import { Toaster } from "@/shared/components/ui/sonner";
import { getLocale } from "next-intl/server";
import { DEFAULT_OG_IMAGE_PATH } from "@/shared/lib/seo/constants";
import { getMetadataSiteUrl, joinSitePath } from "@/shared/lib/site-url";
import "./globals.css";

const interLatin = Inter({ subsets: ["latin"], variable: "--font-inter" });
const interCyrillic = Inter({ subsets: ["cyrillic"], variable: "--font-inter" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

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
  return (
    <html lang={locale} className={`${inter.variable} ${outfit.variable}`}>
      <head>
        <link rel="preconnect" href="https://images.unsplash.com" />
      </head>
      <body>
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
