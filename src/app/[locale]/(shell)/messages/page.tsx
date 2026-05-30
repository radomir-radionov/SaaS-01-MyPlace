import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getPathname } from "@/shared/i18n/navigation";

type PageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export default async function MessagesPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  redirect(getPathname({ locale, href: "/requests" }));
}
