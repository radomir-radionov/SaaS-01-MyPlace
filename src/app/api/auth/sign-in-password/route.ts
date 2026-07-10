import { cookies } from "next/headers";

import { PROFILE_BANNED_CODE } from "@/app/api/_lib/business-access-auth";
import { signInPasswordSchema } from "@/domains/auth/schemas";
import { toPublicUser } from "@/domains/auth/server/public-user";
import {
  getOrCreateUserProfile,
  readRoleFromUserMetadata,
} from "@/domains/auth/server/user-profile";
import { enforceSignInAbuseGuards } from "@/shared/lib/abuse/auth-abuse-guards";
import {
  createClient,
  isSupabaseAuthConfigured,
} from "@/shared/lib/supabase/auth/server";

const AUTH_NOT_CONFIGURED =
  "Sign-in is not configured on this deployment. Add SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in Vercel → Project → Settings → Environment Variables, then redeploy.";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = signInPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  if (!isSupabaseAuthConfigured()) {
    return Response.json({ error: AUTH_NOT_CONFIGURED }, { status: 503 });
  }

  const abuseResponse = await enforceSignInAbuseGuards(
    request,
    parsed.data.turnstileToken,
  );
  if (abuseResponse) {
    return abuseResponse;
  }

  const { email, password } = parsed.data;
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return Response.json(
      { error: error.message || "Sign-in failed" },
      { status: 401 },
    );
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return Response.json(
      { error: "Failed to load signed-in user" },
      { status: 500 },
    );
  }

  const fallbackRole =
    readRoleFromUserMetadata(user.user_metadata) ?? "client";
  const profile = await getOrCreateUserProfile(user.id, fallbackRole);

  if (profile.status === "banned") {
    await supabase.auth.signOut();
    return Response.json(
      {
        error:
          "Your account is banned. Contact support if you believe this is a mistake.",
        code: PROFILE_BANNED_CODE,
      },
      { status: 403 },
    );
  }

  return Response.json({ user: toPublicUser(user, profile) });
}
