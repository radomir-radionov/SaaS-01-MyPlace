import { getSessionUser } from "@/domains/auth/server/get-session-user";
import {
  getOrCreateUserProfile,
  getUserProfile,
  readRoleFromUserMetadata,
} from "@/domains/auth/server/user-profile";
import type { UserRole } from "@/domains/auth/schemas/user-profile";
import { isBusinessOwnedByUser } from "@/domains/business/server/ownership";
import { isBusinessPageActive } from "@/domains/business/server/page-active";
import { NextResponse } from "next/server";

export type BusinessAccessAction =
  | "update_business"
  | "mutate_catalog"
  | "delete_business";

export const PROFILE_BANNED_CODE = "PROFILE_BANNED";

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

export async function assertProfileNotBanned(
  userId: string,
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  const profile = await getUserProfile(userId);
  if (profile?.status === "banned") {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "Your account is banned. Contact support if you believe this is a mistake.",
          code: PROFILE_BANNED_CODE,
        },
        { status: 403 },
      ),
    };
  }
  return { ok: true };
}

/** Session required and profile must not be banned (mutating routes). */
export async function requireActiveSessionUser(): Promise<
  | { ok: true; userId: string }
  | { ok: false; response: NextResponse }
> {
  const session = await requireSessionUser();
  if (!session.ok) return session;
  const ban = await assertProfileNotBanned(session.userId);
  if (!ban.ok) return ban;
  return session;
}

async function resolveUserRole(userId: string): Promise<UserRole> {
  const sessionUser = await getSessionUser();
  const fromMeta =
    sessionUser?.id === userId
      ? readRoleFromUserMetadata(sessionUser.user_metadata)
      : null;
  const profile = await getOrCreateUserProfile(userId, fromMeta ?? "client");
  return profile.role;
}

export async function requireBusinessAccess(
  businessId: number,
  action: BusinessAccessAction,
): Promise<
  | { ok: true; userId: string; role: UserRole }
  | { ok: false; response: NextResponse }
> {
  const session = await requireActiveSessionUser();
  if (!session.ok) return session;

  const role = await resolveUserRole(session.userId);

  if (action === "delete_business") {
    if (role !== "owner") {
      return {
        ok: false,
        response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
      };
    }
    const owns = await isBusinessOwnedByUser(businessId, session.userId);
    if (!owns) {
      return {
        ok: false,
        response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
      };
    }
    return { ok: true, userId: session.userId, role };
  }

  if (action === "mutate_catalog") {
    if (role === "admin") {
      return { ok: true, userId: session.userId, role };
    }
    if (role === "owner") {
      const owns = await isBusinessOwnedByUser(businessId, session.userId);
      if (owns) {
        const active = await isBusinessPageActive(businessId);
        if (!active) {
          return {
            ok: false,
            response: NextResponse.json(
              {
                error:
                  "This page is inactive on your plan. Activate it from Pages to edit.",
                code: "OWNER_PAGE_INACTIVE",
              },
              { status: 403 },
            ),
          };
        }
        return { ok: true, userId: session.userId, role };
      }
    }
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  // update_business: owner of this listing only
  if (role !== "owner") {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  const owns = await isBusinessOwnedByUser(businessId, session.userId);
  if (!owns) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  const active = await isBusinessPageActive(businessId);
  if (!active) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "This page is inactive on your plan. Activate it from Pages to edit.",
          code: "OWNER_PAGE_INACTIVE",
        },
        { status: 403 },
      ),
    };
  }
  return { ok: true, userId: session.userId, role };
}

export async function requireOwnerRole(): Promise<
  | { ok: true; userId: string; role: UserRole }
  | { ok: false; response: NextResponse }
> {
  const session = await requireActiveSessionUser();
  if (!session.ok) return session;
  const role = await resolveUserRole(session.userId);
  if (role !== "owner" && role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { ok: true, userId: session.userId, role };
}

/** Consumer-only actions limited to product role `client` (e.g. subscription tier). */
export async function requireClientRole(): Promise<
  | { ok: true; userId: string; role: UserRole }
  | { ok: false; response: NextResponse }
> {
  const session = await requireActiveSessionUser();
  if (!session.ok) return session;
  const role = await resolveUserRole(session.userId);
  if (role !== "client") {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { ok: true, userId: session.userId, role };
}

/** Reviews and other signed-in shopper actions for `client` or `owner`. */
export async function requireShopperRole(): Promise<
  | { ok: true; userId: string; role: UserRole }
  | { ok: false; response: NextResponse }
> {
  const session = await requireActiveSessionUser();
  if (!session.ok) return session;
  const role = await resolveUserRole(session.userId);
  if (role !== "client" && role !== "owner") {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { ok: true, userId: session.userId, role };
}
