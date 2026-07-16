"use client";

import { useRef } from "react";

import { seedBusinessFollowsStore } from "@/domains/business/hooks/use-business-follows";
import { seedClientFavoritesStore } from "@/domains/business/hooks/use-client-favorites";
import type { ConsumerSavedShellSnapshot } from "@/domains/business/server/get-consumer-saved-shell-snapshot";

type ConsumerSavedStateHydratorProps = Readonly<{
  snapshot: ConsumerSavedShellSnapshot | null;
}>;

/** Seeds sidebar counts from RSC before DashboardLayout reads the client stores. */
export function ConsumerSavedStateHydrator({
  snapshot,
}: ConsumerSavedStateHydratorProps) {
  const seededKeyRef = useRef<string | null>(null);

  if (snapshot) {
    const seedKey = `${snapshot.userId}:${snapshot.favoriteKeys.length}:${snapshot.followedSlugs.length}`;
    if (seededKeyRef.current !== seedKey) {
      seededKeyRef.current = seedKey;
      seedClientFavoritesStore(snapshot.favoriteKeys, snapshot.userId);
      seedBusinessFollowsStore(snapshot.followedSlugs, snapshot.userId);
    }
  }

  return null;
}
