import {cookies, headers} from "next/headers";
import {redirect} from "next/navigation";
import {getStrictLocaleFromAcceptLanguage} from "@/shared/i18n/locale-detection";
/**
 * `http://localhost:3000/` has no `[locale]` segment. This route ensures `/` always
 * forwards to `/{locale}` so the home page at `[locale]/page.tsx` loads (same rules as
 * middleware: `NEXT_LOCALE` cookie, then strict Accept-Language → `ru` or `en`).
 */
export default async function RootPage() {
  const cookieStore = await cookies();
  const headersList = await headers();

  const cookieLocale = cookieStore.get("NEXT_LOCALE")?.value;
  if (cookieLocale === "en" || cookieLocale === "ru") {
    redirect(`/${cookieLocale}`);
  }

  const locale = getStrictLocaleFromAcceptLanguage(
    headersList.get("accept-language"),
  );
  redirect(`/${locale}`);
}
