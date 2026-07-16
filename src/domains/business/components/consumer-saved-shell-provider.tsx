"use client";

import { createContext, useContext, type ReactNode } from "react";

import { seedBusinessFollowsStore } from "@/domains/business/hooks/use-business-follows";
import { seedClientFavoritesStore } from "@/domains/business/hooks/use-client-favorites";
import type { ConsumerSavedShellSnapshot } from "@/domains/business/server/get-consumer-saved-shell-snapshot";

const ConsumerSavedShellSnapshotContext =
  createContext<ConsumerSavedShellSnapshot | null>(null);

type ConsumerSavedShellProviderProps = Readonly<{
  snapshot: ConsumerSavedShellSnapshot | null;
  children: ReactNode;
}>;

let lastSeededKey: string | null = null;

function seedConsumerSavedStores(snapshot: ConsumerSavedShellSnapshot): void {
  const seedKey = `${snapshot.userId}:${snapshot.favoriteKeys.length}:${snapshot.followedSlugs.length}`;
  if (lastSeededKey === seedKey) return;
  lastSeededKey = seedKey;
  seedClientFavoritesStore(snapshot.favoriteKeys, snapshot.userId);
  seedBusinessFollowsStore(snapshot.followedSlugs, snapshot.userId);
}

/** Seeds client stores from RSC and exposes server counts for sidebar badges. */
export function ConsumerSavedShellProvider({
  snapshot,
  children,
}: ConsumerSavedShellProviderProps) {
  if (snapshot) {
    seedConsumerSavedStores(snapshot);
  }

  return (
    <ConsumerSavedShellSnapshotContext.Provider value={snapshot}>
      {children}
    </ConsumerSavedShellSnapshotContext.Provider>
  );
}

export function useConsumerSavedShellSnapshot(): ConsumerSavedShellSnapshot | null {
  return useContext(ConsumerSavedShellSnapshotContext);
}
