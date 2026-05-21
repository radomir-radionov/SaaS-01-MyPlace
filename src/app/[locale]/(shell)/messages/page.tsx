import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Loader2 } from "lucide-react";
import { MessagesPageClient } from "@/domains/chat/components/messages-page-client";
import { getPathname } from "@/shared/i18n/navigation";
import { routing } from "@/shared/i18n/routing";

export const dynamic = "force-dynamic";

type PageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });
  const path = await getPathname({ locale, href: "/messages" });

  return {
    title: t("consumer.messages.metaTitle"),
    description: t("consumer.messages.metaDescription"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({ locale: "en", href: "/messages" }),
        ru: await getPathname({ locale: "ru", href: "/messages" }),
        "x-default": await getPathname({
          locale: routing.defaultLocale,
          href: "/messages",
        }),
      },
    },
  };
}

function MessagesPageFallback() {
  return (
    <div className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
      <Loader2 className="size-6 animate-spin" aria-hidden />
    </div>
  );
}

export default async function MessagesPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={<MessagesPageFallback />}>
      <MessagesPageClient />
    </Suspense>
  );
}
