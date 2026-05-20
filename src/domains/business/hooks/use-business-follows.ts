"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { createPersistedSetStore } from "@/shared/lib/create-persisted-set-store";

const STORAGE_KEY = "myplace-followed-business-slugs";
const followsStore = createPersistedSetStore(STORAGE_KEY);

/** Client follows for seller pages (localStorage until API exists). */
export function useBusinessFollows() {
  const slugs = useSyncExternalStore(
    followsStore.subscribe,
    followsStore.getSnapshot,
    followsStore.getServerSnapshot,
  );

  const followedSlugs = useMemo(
    () => [...slugs].sort((a, b) => a.localeCompare(b)),
    [slugs],
  );

  const isFollowing = useCallback((slug: string) => slugs.has(slug), [slugs]);

  const toggleFollow = useCallback((slug: string): boolean => {
    let nextState = false;
    followsStore.mutate((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) {
        next.delete(slug);
        nextState = false;
      } else {
        next.add(slug);
        nextState = true;
      }
      return next;
    });
    return nextState;
  }, []);

  return { followedSlugs, isFollowing, toggleFollow };
}
