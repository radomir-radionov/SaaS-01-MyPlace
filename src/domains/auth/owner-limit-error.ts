import type { OwnerLimitCode } from "@/domains/auth/owner-subscription-limits";
import { ApiError } from "@/domains/business/queries/api-client";

const OWNER_LIMIT_CODES = new Set<OwnerLimitCode>([
  "OWNER_LIMIT_BUSINESSES",
  "OWNER_LIMIT_CATEGORIES",
  "OWNER_LIMIT_SERVICES",
  "OWNER_LIMIT_PRODUCTS",
]);

export function isOwnerLimitCode(value: unknown): value is OwnerLimitCode {
  return (
    typeof value === "string" &&
    OWNER_LIMIT_CODES.has(value as OwnerLimitCode)
  );
}

export function getOwnerLimitCodeFromError(
  error: unknown,
): OwnerLimitCode | null {
  if (!(error instanceof ApiError)) return null;
  return isOwnerLimitCode(error.code) ? error.code : null;
}
