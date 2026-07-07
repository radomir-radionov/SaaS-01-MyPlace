import { NextResponse } from "next/server";

import {
  checkOwnerBusinessLimit,
  checkOwnerCategoryLimit,
  checkOwnerProductLimit,
  checkOwnerServiceLimit,
  getOwnerSubscriptionSummary,
  type OwnerLimitViolation,
} from "@/domains/auth/server/owner-subscription";
import type { OwnerLimitCode } from "@/domains/auth/owner-subscription-limits";
import {
  getOrCreateUserProfile,
  readRoleFromUserMetadata,
} from "@/domains/auth/server/user-profile";
import { getSessionUser } from "@/domains/auth/server/get-session-user";

const LIMIT_MESSAGES: Record<OwnerLimitCode, string> = {
  OWNER_LIMIT_BUSINESSES: "Business page limit reached for your plan",
  OWNER_LIMIT_CATEGORIES: "Catalog category limit reached for your plan",
  OWNER_LIMIT_SERVICES: "Service limit reached for your plan",
  OWNER_LIMIT_PRODUCTS: "Product limit reached for your plan",
};

export function ownerLimitResponse(violation: OwnerLimitViolation) {
  return NextResponse.json(
    {
      error: LIMIT_MESSAGES[violation.code],
      code: violation.code,
      limit: violation.limit,
      current: violation.current,
    },
    { status: 403 },
  );
}

async function ownerSummaryForUser(userId: string) {
  const sessionUser = await getSessionUser();
  const fromMeta =
    sessionUser?.id === userId
      ? readRoleFromUserMetadata(sessionUser.user_metadata)
      : null;
  return getOwnerSubscriptionSummary(userId, fromMeta === "owner" ? "owner" : "client");
}

/** Enforce owner catalog limits; admins skip checks. */
export async function requireOwnerWithinBusinessLimit(
  userId: string,
  role: string,
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  if (role !== "owner") return { ok: true };

  const summary = await ownerSummaryForUser(userId);
  const violation = checkOwnerBusinessLimit(summary);
  if (violation) {
    return { ok: false, response: ownerLimitResponse(violation) };
  }
  return { ok: true };
}

export async function requireOwnerWithinServiceLimit(
  userId: string,
  role: string,
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  if (role !== "owner") return { ok: true };

  const summary = await ownerSummaryForUser(userId);
  const violation = checkOwnerServiceLimit(summary);
  if (violation) {
    return { ok: false, response: ownerLimitResponse(violation) };
  }
  return { ok: true };
}

export async function requireOwnerWithinProductLimit(
  userId: string,
  role: string,
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  if (role !== "owner") return { ok: true };

  const summary = await ownerSummaryForUser(userId);
  const violation = checkOwnerProductLimit(summary);
  if (violation) {
    return { ok: false, response: ownerLimitResponse(violation) };
  }
  return { ok: true };
}

export async function requireOwnerWithinCategoryLimit(
  userId: string,
  role: string,
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  if (role !== "owner") return { ok: true };

  const summary = await ownerSummaryForUser(userId);
  const violation = checkOwnerCategoryLimit(summary);
  if (violation) {
    return { ok: false, response: ownerLimitResponse(violation) };
  }
  return { ok: true };
}

export async function getOwnerSubscriptionForMine(userId: string) {
  const sessionUser = await getSessionUser();
  const fromMeta =
    sessionUser?.id === userId
      ? readRoleFromUserMetadata(sessionUser.user_metadata)
      : null;
  const profile = await getOrCreateUserProfile(
    userId,
    fromMeta ?? "client",
  );
  if (profile.role !== "owner") {
    return null;
  }
  return getOwnerSubscriptionSummary(userId, "owner");
}
