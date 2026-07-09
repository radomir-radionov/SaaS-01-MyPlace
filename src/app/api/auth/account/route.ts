import { cookies } from "next/headers";

import { deleteAccountRelatedData } from "@/domains/auth/server/account-deletion";
import { getSessionUser } from "@/domains/auth/server/get-session-user";
import { revalidateHomePages } from "@/shared/lib/revalidation/public-catalog";
import { createClient } from "@/shared/lib/supabase/auth/server";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

export const runtime = "nodejs";

export async function DELETE() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return Response.json({ error: "Not authenticated" }, { status: 401 });
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return Response.json(
      { error: "Account deletion is not configured" },
      { status: 500 },
    );
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { error: signOutError } = await supabase.auth.signOut({
    scope: "global",
  });
  if (signOutError) {
    return Response.json(
      { error: signOutError.message || "Could not sign out" },
      { status: 500 },
    );
  }

  try {
    await deleteAccountRelatedData(supabaseAdmin, sessionUser.id);
  } catch (cleanupError) {
    console.error("[auth/account] Failed to delete related data:", cleanupError);
    return Response.json(
      {
        error:
          cleanupError instanceof Error
            ? cleanupError.message
            : "Could not delete account data",
      },
      { status: 500 },
    );
  }

  const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(
    sessionUser.id,
  );
  if (deleteError) {
    console.error("[auth/account] Failed to delete account:", deleteError);
    return Response.json(
      { error: deleteError.message || "Could not delete account" },
      { status: 500 },
    );
  }

  revalidateHomePages();

  return Response.json({ ok: true });
}
