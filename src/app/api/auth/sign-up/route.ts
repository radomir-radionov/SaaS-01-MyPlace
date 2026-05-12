import { cookies } from "next/headers";

import { signUpSchema } from "@/domains/auth/schemas";
import { createClient } from "@/utils/supabase/server";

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

  const parsed = signUpSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  const { email, password, locale } = parsed.data;
  const origin = requestOrigin(request);
  const emailRedirectTo = `${origin}/${locale}/dashboard`;

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo },
  });

  if (error) {
    return Response.json(
      { error: error.message || "Sign-up failed" },
      { status: 400 },
    );
  }

  return Response.json({ ok: true, hasSession: Boolean(data.session) });
}
