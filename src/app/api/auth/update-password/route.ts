import { cookies } from "next/headers";

import {
  PROFILE_BANNED_CODE,
  assertProfileNotBanned,
} from "@/app/api/_lib/business-access-auth";
import { updatePasswordSchema } from "@/domains/auth/schemas";
import { getSessionUser } from "@/domains/auth/server/get-session-user";
import { createClient } from "@/shared/lib/supabase/auth/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return Response.json({ error: "Not authenticated" }, { status: 401 });
    }

    const ban = await assertProfileNotBanned(sessionUser.id);
    if (!ban.ok) {
      const body = (await ban.response.json()) as {
        error?: string;
        code?: string;
      };
      return Response.json(
        {
          error: body.error ?? "Your account is banned.",
          code: body.code ?? PROFILE_BANNED_CODE,
        },
        { status: 403 },
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = updatePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request" },
        { status: 400 },
      );
    }

    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);
    const { error } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });

    if (error) {
      return Response.json(
        { error: error.message || "Could not update password" },
        { status: 400 },
      );
    }

    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Failed to update password" }, { status: 500 });
  }
}
