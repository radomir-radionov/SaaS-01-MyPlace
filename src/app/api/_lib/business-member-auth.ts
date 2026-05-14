import { getSessionUser } from "@/domains/auth/server/get-session-user";
import type { BusinessMemberRole } from "@/domains/business/schemas/membership";
import { businessMemberRoleAtLeast } from "@/domains/business/schemas/membership";
import { getMembership } from "@/domains/business/server/membership";
import { NextResponse } from "next/server";

export async function requireSessionUser(): Promise<
  | { ok: true; userId: string }
  | { ok: false; response: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { ok: true, userId: user.id };
}

export async function requireBusinessMember(
  businessId: number,
  minimumRole: BusinessMemberRole,
): Promise<
  | { ok: true; userId: string; role: BusinessMemberRole }
  | { ok: false; response: NextResponse }
> {
  const session = await requireSessionUser();
  if (!session.ok) return session;
  const role = await getMembership(session.userId, businessId);
  if (role == null || !businessMemberRoleAtLeast(role, minimumRole)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { ok: true, userId: session.userId, role };
}
