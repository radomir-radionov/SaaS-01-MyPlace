import createMiddleware from "next-intl/middleware";
import type {NextRequest} from "next/server";
import {routing} from "./src/shared/i18n/routing";
import {withStrictAcceptLanguage} from "./src/shared/i18n/locale-detection";
import {updateSession} from "./src/utils/supabase/middleware";

const handleI18n = createMiddleware(routing);

export default async function middleware(request: NextRequest) {
  const requestForIntl = withStrictAcceptLanguage(request);
  const intlResponse = handleI18n(requestForIntl);
  return updateSession(request, await Promise.resolve(intlResponse));
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
