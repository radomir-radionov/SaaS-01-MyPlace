"use client";

import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { canEditCatalog, hasOwnerNavAccess } from "@/domains/auth/user-role";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import type { MyBusinessRow } from "@/domains/business/schemas";
import type { OwnerSubscriptionSummary } from "@/domains/auth/owner-subscription-limits";
import {
  type DemoPageClaimStatus,
  useMyBusinesses,
} from "@/domains/business/queries";

export type DashboardWorkspaceContextValue = {
  ownedBusinesses: MyBusinessRow[];
  /** Shared demo page claim state for the current user. */
  demoPageClaimStatus: DemoPageClaimStatus;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  /** True if the user can mutate catalog (services/products). */
  canEditCatalog: boolean;
  /** True if the user is an owner (seller nav, manage listings). */
  canManageListings: boolean;
  /** First owned business (for default slug / preview). */
  firstOwnedBusiness: MyBusinessRow | null;
  /** Owner plan limits and usage (null for clients/admins). */
  subscription: OwnerSubscriptionSummary | null;
};

const DashboardWorkspaceContext =
  createContext<DashboardWorkspaceContextValue | null>(null);

export function DashboardWorkspaceProvider({ children }: { children: ReactNode }) {
  const { data: user } = useCurrentUser();
  const { data, isLoading, error, refetch } = useMyBusinesses(user != null);
  const ownedBusinesses = useMemo(
    () => data?.businesses ?? [],
    [data],
  );
  const demoPageClaimStatus = data?.demoPage.claimStatus ?? "available";
  const subscription = data?.subscription ?? null;

  const value = useMemo((): DashboardWorkspaceContextValue => {
    const canManageListings =
      hasOwnerNavAccess(user) && ownedBusinesses.length > 0;
    const firstOwnedBusiness = ownedBusinesses[0] ?? null;

    return {
      ownedBusinesses,
      demoPageClaimStatus,
      isLoading,
      error: error instanceof Error ? error : null,
      refetch,
      canEditCatalog: canEditCatalog(user),
      canManageListings,
      firstOwnedBusiness,
      subscription,
    };
  }, [
    ownedBusinesses,
    demoPageClaimStatus,
    isLoading,
    error,
    refetch,
    user,
    subscription,
  ]);

  return (
    <DashboardWorkspaceContext.Provider value={value}>
      {children}
    </DashboardWorkspaceContext.Provider>
  );
}

export function useDashboardWorkspace(): DashboardWorkspaceContextValue {
  const ctx = useContext(DashboardWorkspaceContext);
  if (!ctx) {
    throw new Error(
      "useDashboardWorkspace must be used within DashboardWorkspaceProvider",
    );
  }
  return ctx;
}
