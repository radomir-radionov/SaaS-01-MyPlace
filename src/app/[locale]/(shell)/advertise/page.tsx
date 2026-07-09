import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";

import { withLocalePrefix } from "@/shared/i18n/auth-paths";

export const dynamic = "force-static";

type Props = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export default async function AdvertiseRedirectPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  redirect(withLocalePrefix(locale, "/monetization#advertise"));
}
