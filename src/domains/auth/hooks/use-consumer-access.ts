"use client";

import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import type { PublicUser } from "@/domains/auth/types/public-user";
import {
  canAccessMessages,
  canAddToFavorites,
  canAddToRequest,
  canFollowBusiness,
  canSendMessage,
  canSubmitReview,
  canAccessPricing,
  canSubscribe,
  hasSubscriptionProduct,
  isGuestUser,
} from "@/domains/auth/user-role";

export type ConsumerAccess = Readonly<{
  user: PublicUser | null | undefined;
  isLoading: boolean;
  isGuest: boolean;
  canSubmitReview: boolean;
  canFollowBusiness: boolean;
  canAddToFavorites: boolean;
  canAddToRequest: boolean;
  canSendMessage: boolean;
  canAccessMessages: boolean;
  canSubscribe: boolean;
  canAccessPricing: boolean;
  hasSubscriptionProduct: boolean;
}>;

/** Role-based consumer capabilities for public/browse UI. See .cursor/rules/features/consumer.mdc and roles.mdc */
export function useConsumerAccess(): ConsumerAccess {
  const { data: user, isLoading } = useCurrentUser();

  return {
    user,
    isLoading,
    isGuest: isGuestUser(user),
    canSubmitReview: canSubmitReview(user),
    canFollowBusiness: canFollowBusiness(user),
    canAddToFavorites: canAddToFavorites(user),
    canAddToRequest: canAddToRequest(user),
    canSendMessage: canSendMessage(user),
    canAccessMessages: canAccessMessages(user),
    canSubscribe: canSubscribe(user),
    canAccessPricing: canAccessPricing(user),
    hasSubscriptionProduct: hasSubscriptionProduct(user),
  };
}
