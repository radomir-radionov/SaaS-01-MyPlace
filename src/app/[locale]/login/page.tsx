import {redirect} from "next/navigation";

import {withLocalePrefix} from "@/shared/i18n/auth-paths";

export default async function LoginPage({
  params,
}: Readonly<{
  params: Promise<{locale: string}>;
}>) {
  const {locale} = await params;
  redirect(withLocalePrefix(locale, "/dashboard"));
}
