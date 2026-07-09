import { NextResponse } from "next/server";

import {
  ownerBusinessLimitViolation,
  ownerPageLimitsFromCount,
} from "@/domains/auth/owner-page-limits";
import { listBusinessesOwnedByUser } from "@/domains/business/server/ownership";

const LIMIT_MESSAGE = "Business page limit reached";

export function ownerPageLimitResponse(
  violation: NonNullable<ReturnType<typeof ownerBusinessLimitViolation>>,
) {
  return NextResponse.json(
    {
      error: LIMIT_MESSAGE,
      code: violation.code,
      limit: violation.limit,
      current: violation.current,
    },
    { status: 403 },
  );
}

/** Owners may own at most {@link MAX_OWNER_BUSINESSES} pages; admins skip checks. */
export async function requireOwnerWithinPageLimit(
  userId: string,
  role: string,
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  if (role !== "owner") return { ok: true };

  const businesses = await listBusinessesOwnedByUser(userId);
  const violation = ownerBusinessLimitViolation(businesses.length);
  if (violation) {
    return { ok: false, response: ownerPageLimitResponse(violation) };
  }
  return { ok: true };
}

export async function getOwnerPageLimitsForUser(userId: string, role: string) {
  if (role !== "owner") {
    return ownerPageLimitsFromCount(0);
  }
  const businesses = await listBusinessesOwnedByUser(userId);
  return ownerPageLimitsFromCount(businesses.length);
}
