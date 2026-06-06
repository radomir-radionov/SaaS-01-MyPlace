import { cookies } from "next/headers";

import { createClient } from "@/shared/lib/supabase/auth/server";

export const runtime = "nodejs";

export async function POST() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { error } = await supabase.auth.signOut();
  if (error) {
    return Response.json(
      { error: error.message || "Sign-out failed" },
      { status: 400 },
    );
  }
  return Response.json({ ok: true });
}
