import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { withLocalePrefix } from "@/shared/i18n/auth-paths";
import { createClient } from "@/utils/supabase/server";

/**
 * Server-component guard for auth surfaces (sign-in, sign-up, forgot-password).
 * If the visitor already has a Supabase session, sends them to home (`/`)
 * so signed-in users can't see the auth forms. Mirrors the inverse check in
 * middleware (`signedInShouldLeaveAuthSurface`).
 *
 * When Supabase env vars are absent (demo mode) this is a no-op.
 */
export async function redirectIfAuthed(locale: string): Promise<void> {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !supabaseKey) return;

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect(withLocalePrefix(locale, "/"));
  }
}
