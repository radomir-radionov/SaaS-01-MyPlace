import type { SubscriptionTier } from "@/domains/auth/schemas/user-profile";

export type OwnerPlanLimits = Readonly<{
  maxBusinesses: number;
  maxCategories: number;
  maxServices: number;
  maxProducts: number;
}>;

export type OwnerUsage = Readonly<{
  businesses: number;
  categories: number;
  services: number;
  products: number;
}>;

export const OWNER_FREE_LIMITS: OwnerPlanLimits = {
  maxBusinesses: 1,
  maxCategories: 3,
  maxServices: 6,
  maxProducts: 6,
} as const;

export const OWNER_PRO_LIMITS: OwnerPlanLimits = {
  maxBusinesses: 3,
  maxCategories: 20,
  maxServices: 100,
  maxProducts: 100,
} as const;

export type OwnerLimitCode =
  | "OWNER_LIMIT_BUSINESSES"
  | "OWNER_LIMIT_CATEGORIES"
  | "OWNER_LIMIT_SERVICES"
  | "OWNER_LIMIT_PRODUCTS";

export type OwnerSubscriptionSummary = Readonly<{
  tier: SubscriptionTier;
  usage: OwnerUsage;
  limits: OwnerPlanLimits;
  canCreateBusiness: boolean;
  canCreateCategory: boolean;
  canCreateService: boolean;
  canCreateProduct: boolean;
  canAccessOverview: boolean;
}>;

export function isOwnerProTier(tier: SubscriptionTier): boolean {
  return tier === "pro" || tier === "pro_plus";
}

export function limitsForOwnerTier(tier: SubscriptionTier): OwnerPlanLimits {
  return isOwnerProTier(tier) ? OWNER_PRO_LIMITS : OWNER_FREE_LIMITS;
}

export function isWithinOwnerLimit(
  usage: number,
  max: number,
): boolean {
  return usage < max;
}
