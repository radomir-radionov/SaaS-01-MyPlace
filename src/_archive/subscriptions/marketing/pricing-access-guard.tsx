"use client";

import { useEffect, type ReactNode } from "react";

import { canAccessPricing } from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { useRouter } from "@/shared/i18n/navigation";

type PricingAccessGuardProps = Readonly<{
  children: ReactNode;
}>;

/** Clients use free features only — owners, admins, and guests may view seller pricing. */
export function PricingAccessGuard({ children }: PricingAccessGuardProps) {
  const router = useRouter();
  const { data: user, isSessionLoading } = useCurrentUser();

  const shouldRedirect =
    !isSessionLoading && user != null && !canAccessPricing(user);

  useEffect(() => {
    if (shouldRedirect) {
      router.replace("/");
    }
  }, [shouldRedirect, router]);

  if (isSessionLoading || shouldRedirect) {
    return null;
  }

  return children;
}
