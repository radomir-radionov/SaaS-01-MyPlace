"use client";

import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import type { MyBusinessRow } from "@/domains/business/schemas";
import { useMyBusinesses } from "@/domains/business/queries";

export type DashboardWorkspaceContextValue = {
  businesses: MyBusinessRow[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  /** True if the user can mutate catalog (services/goods) on at least one business. */
  canEditCatalogSomewhere: boolean;
  /** True if the user is admin on at least one business (member management, business row updates). */
  canAdminSomewhere: boolean;
  /** True when every membership is viewer-only (or no businesses). */
  isViewerOnlyEverywhere: boolean;
  /** First business where the user is admin (for team UI). */
  firstAdminBusiness: MyBusinessRow | null;
};

const DashboardWorkspaceContext =
  createContext<DashboardWorkspaceContextValue | null>(null);

export function DashboardWorkspaceProvider({ children }: { children: ReactNode }) {
  const { data, isLoading, error, refetch } = useMyBusinesses();
  const businesses = data?.businesses ?? [];

  const value = useMemo((): DashboardWorkspaceContextValue => {
    const canEditCatalogSomewhere = businesses.some(
      (b) => b.role === "admin" || b.role === "editor",
    );
    const canAdminSomewhere = businesses.some((b) => b.role === "admin");
    const isViewerOnlyEverywhere =
      businesses.length > 0 &&
      businesses.every((b) => b.role === "viewer");
    const firstAdminBusiness =
      businesses.find((b) => b.role === "admin") ?? null;

    return {
      businesses,
      isLoading,
      error: error instanceof Error ? error : null,
      refetch,
      canEditCatalogSomewhere,
      canAdminSomewhere,
      isViewerOnlyEverywhere,
      firstAdminBusiness,
    };
  }, [businesses, isLoading, error, refetch]);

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
