import type { SubscriptionTier } from "@/domains/auth/schemas/user-profile";
import {
  limitsForOwnerTier,
  type OwnerLimitCode,
  type OwnerPlanLimits,
  type OwnerSubscriptionSummary,
  type OwnerUsage,
} from "@/domains/auth/owner-subscription-limits";
import { getOwnerCatalogUsage } from "@/domains/business/server/owner-usage";
import { getOrCreateUserProfile } from "@/domains/auth/server/user-profile";

export type OwnerLimitViolation = Readonly<{
  code: OwnerLimitCode;
  limit: number;
  current: number;
}>;

export type { OwnerSubscriptionSummary };

function buildSummary(
  tier: SubscriptionTier,
  usage: OwnerUsage,
): OwnerSubscriptionSummary {
  const limits = limitsForOwnerTier(tier);
  const isPro = tier === "pro" || tier === "pro_plus";

  return {
    tier,
    usage,
    limits,
    canCreateBusiness: usage.businesses < limits.maxBusinesses,
    canCreateCategory: usage.categories < limits.maxCategories,
    canCreateService: usage.services < limits.maxServices,
    canCreateProduct: usage.products < limits.maxProducts,
    canAccessOverview: isPro,
  };
}

export async function getOwnerSubscriptionSummary(
  userId: string,
  fallbackRole: "client" | "owner" = "owner",
): Promise<OwnerSubscriptionSummary> {
  const [profile, usage] = await Promise.all([
    getOrCreateUserProfile(userId, fallbackRole),
    getOwnerCatalogUsage(userId),
  ]);
  return buildSummary(profile.subscriptionTier, usage);
}

export function checkOwnerBusinessLimit(
  summary: OwnerSubscriptionSummary,
): OwnerLimitViolation | null {
  if (summary.canCreateBusiness) return null;
  return {
    code: "OWNER_LIMIT_BUSINESSES",
    limit: summary.limits.maxBusinesses,
    current: summary.usage.businesses,
  };
}

export function checkOwnerServiceLimit(
  summary: OwnerSubscriptionSummary,
): OwnerLimitViolation | null {
  if (summary.canCreateService) return null;
  return {
    code: "OWNER_LIMIT_SERVICES",
    limit: summary.limits.maxServices,
    current: summary.usage.services,
  };
}

export function checkOwnerProductLimit(
  summary: OwnerSubscriptionSummary,
): OwnerLimitViolation | null {
  if (summary.canCreateProduct) return null;
  return {
    code: "OWNER_LIMIT_PRODUCTS",
    limit: summary.limits.maxProducts,
    current: summary.usage.products,
  };
}

export function checkOwnerCategoryLimit(
  summary: OwnerSubscriptionSummary,
): OwnerLimitViolation | null {
  if (summary.canCreateCategory) return null;
  return {
    code: "OWNER_LIMIT_CATEGORIES",
    limit: summary.limits.maxCategories,
    current: summary.usage.categories,
  };
}
