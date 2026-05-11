import createMiddleware from "next-intl/middleware";
import type {NextRequest} from "next/server";
import {routing} from "./src/shared/i18n/routing";
import {withStrictAcceptLanguage} from "./src/shared/i18n/locale-detection";

const handleI18n = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  return handleI18n(withStrictAcceptLanguage(request));
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
