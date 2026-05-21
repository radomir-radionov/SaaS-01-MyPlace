import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { PalettePreviewContent } from "@/domains/marketing/components/palette-preview-content";

export const dynamic = "force-static";

type Props = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export const metadata: Metadata = {
  title: "Current palette",
  description: "Reference for the live MyPlace color palette.",
  robots: { index: false, follow: false },
};

export default async function PalettePreviewPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <PalettePreviewContent />;
}
