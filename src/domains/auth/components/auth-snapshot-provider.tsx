"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, type ReactNode } from "react";

import { toAuthMeCacheValue } from "@/domains/auth/queries/auth-me-cache";
import { authKeys } from "@/domains/auth/queries/keys";
import type { ServerAuthSnapshot } from "@/domains/auth/types/server-auth-snapshot";

const AuthSnapshotContext = createContext<ServerAuthSnapshot | null>(null);

type AuthSnapshotProviderProps = Readonly<{
  snapshot: ServerAuthSnapshot;
  children: ReactNode;
}>;

/**
 * Seeds the TanStack Query auth cache synchronously from RSC before children render.
 * Must not use useEffect — children would paint as guests while /me races the snapshot.
 */
export function AuthSnapshotProvider({
  snapshot,
  children,
}: AuthSnapshotProviderProps) {
  const queryClient = useQueryClient();
  const key = authKeys.currentUser();

  // Seed signed-in and guest snapshots so chrome does not paint a loading
  // branch on the client while /api/auth/me is still pending.
  if (queryClient.getQueryData(key) === undefined) {
    queryClient.setQueryData(
      key,
      toAuthMeCacheValue(snapshot.user),
      {
        updatedAt: snapshot.resolvedAtMs,
      },
    );
  }

  return (
    <AuthSnapshotContext.Provider value={snapshot}>
      {children}
    </AuthSnapshotContext.Provider>
  );
}

export function useAuthSnapshot(): ServerAuthSnapshot | undefined {
  return useContext(AuthSnapshotContext) ?? undefined;
}
