import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import { QueryProvider } from "@/shared/providers/query-provider";
import { Toaster } from "@/shared/ui/sonner";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

export const metadata: Metadata = {
  title: "MyPlace - Simple Pages for Services and Goods",
  description:
    "Give every seller one clean page with their main info, services, and goods—easy to share, easy to understand.",
  openGraph: {
    title: "MyPlace - Simple Pages for Services and Goods",
    description:
      "Give every seller one clean page with their main info, services, and goods—easy to share, easy to understand.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable}`}>
      <body>
        <QueryProvider>
          {children}
          <Toaster />
        </QueryProvider>
      </body>
    </html>
  );
}
