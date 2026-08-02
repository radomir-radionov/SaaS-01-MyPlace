export const MAX_OWNER_BUSINESSES = 3;

export const OWNER_LIMIT_BUSINESSES = "OWNER_LIMIT_BUSINESSES" as const;

export type OwnerPageLimitCode = typeof OWNER_LIMIT_BUSINESSES;

export type OwnerPageLimitViolation = Readonly<{
  code: OwnerPageLimitCode;
  limit: number;
  current: number;
}>;

export function canCreateOwnerBusiness(ownedCount: number): boolean {
  return ownedCount < MAX_OWNER_BUSINESSES;
}

export function ownerBusinessLimitViolation(
  ownedCount: number,
): OwnerPageLimitViolation | null {
  if (canCreateOwnerBusiness(ownedCount)) return null;
  return {
    code: OWNER_LIMIT_BUSINESSES,
    limit: MAX_OWNER_BUSINESSES,
    current: ownedCount,
  };
}

export type OwnerPageLimits = Readonly<{
  maxBusinesses: number;
  ownedBusinesses: number;
  canCreateBusiness: boolean;
}>;

export function ownerPageLimitsFromCount(ownedCount: number): OwnerPageLimits {
  return {
    maxBusinesses: MAX_OWNER_BUSINESSES,
    ownedBusinesses: ownedCount,
    canCreateBusiness: canCreateOwnerBusiness(ownedCount),
  };
}
