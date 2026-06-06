import createMiddleware from "next-intl/middleware";
import type {NextRequest} from "next/server";

import {routing} from "@/shared/i18n/routing";
import {withStrictAcceptLanguage} from "@/shared/i18n/locale-detection";
import {updateSession} from "@/shared/lib/supabase/auth/middleware";

const handleI18n = createMiddleware(routing);

/**
 * Next.js 16+ entry: `src/proxy.ts` (formerly `middleware.ts`).
 * next-intl applies locale redirects/rewrites; Supabase session refresh + auth gates run after.
 */
export default async function proxy(request: NextRequest) {
  const requestForIntl = withStrictAcceptLanguage(request);
  const intlResponse = handleI18n(requestForIntl);
  return updateSession(request, await Promise.resolve(intlResponse));
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
