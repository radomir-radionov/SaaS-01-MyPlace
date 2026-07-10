import { cookies } from "next/headers";

import { forgotPasswordSchema } from "@/domains/auth/schemas";
import { enforceForgotPasswordAbuseGuards } from "@/shared/lib/abuse/auth-abuse-guards";
import { withLocalePrefix } from "@/shared/i18n/auth-paths";
import { createClient } from "@/shared/lib/supabase/auth/server";

export const runtime = "nodejs";

function requestOrigin(request: Request): string {
  const origin = request.headers.get("origin");
  if (origin) return origin;
  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  const { email, locale, turnstileToken } = parsed.data;

  const abuseResponse = await enforceForgotPasswordAbuseGuards(
    request,
    email,
    turnstileToken,
  );
  if (abuseResponse) {
    return abuseResponse;
  }

  const origin = requestOrigin(request);
  const redirectTo = new URL(
    withLocalePrefix(locale, "/auth/reset-password"),
    origin,
  ).toString();

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo,
  });

  if (error) {
    return Response.json(
      { error: error.message || "Could not send reset email" },
      { status: 400 },
    );
  }

  return Response.json({ ok: true });
}
