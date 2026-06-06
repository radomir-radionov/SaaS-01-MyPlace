import { cookies } from "next/headers";

import { signInPasswordSchema } from "@/domains/auth/schemas";
import { toPublicUser } from "@/domains/auth/server/public-user";
import {
  getOrCreateUserProfile,
  readRoleFromUserMetadata,
} from "@/domains/auth/server/user-profile";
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

  return Response.json({ user: toPublicUser(user, profile) });
}
