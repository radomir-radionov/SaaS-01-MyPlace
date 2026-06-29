"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { createPersistedSetStore } from "@/shared/lib/create-persisted-set-store";
import { writeFollowedBusinessSlugsCookie } from "@/shared/lib/followed-business-slugs-cookie";
import {
  pushPersistedSetToServer,
  schedulePersistedSetServerSync,
} from "@/shared/lib/sync-consumer-saved-set";

const STORAGE_KEY = "myplace-followed-business-slugs";
const baseFollowsStore = createPersistedSetStore(STORAGE_KEY, {
  onAfterWrite: writeFollowedBusinessSlugsCookie,
});

const followsStore = {
  ...baseFollowsStore,
  getSnapshot() {
    const snapshot = baseFollowsStore.getSnapshot();
    if (typeof window !== "undefined" && snapshot.size > 0) {
      writeFollowedBusinessSlugsCookie(snapshot);
    }
    return snapshot;
  },
};

const FOLLOWS_SYNC_OPTIONS = {
  store: followsStore,
  endpoint: "/consumer/follows",
  bodyKey: "slugs" as const,
  sortMerged: (values: string[]) =>
    [...values].sort((a, b) => a.localeCompare(b)),
};

/** Saved follows for seller pages (synced across devices when signed in). */
export function useBusinessFollows() {
  const { data: user } = useCurrentUser();
  const userId = user?.id ?? null;
  const syncedUserRef = useRef<string | null>(null);
  const userIdRef = useRef<string | null>(null);
  userIdRef.current = userId;

  const slugs = useSyncExternalStore(
    followsStore.subscribe,
    followsStore.getSnapshot,
    followsStore.getServerSnapshot,
  );

  const followedSlugs = useMemo(
    () => [...slugs].sort((a, b) => a.localeCompare(b)),
    [slugs],
  );

  useEffect(() => {
    if (!userId) {
      syncedUserRef.current = null;
      return;
    }
    if (syncedUserRef.current === userId) return;
    syncedUserRef.current = userId;
    schedulePersistedSetServerSync(FOLLOWS_SYNC_OPTIONS);
  }, [userId]);

  useEffect(() => {
    writeFollowedBusinessSlugsCookie(slugs);
  }, [slugs]);

  const pushToServer = useCallback(() => {
    if (!userIdRef.current) return;
    pushPersistedSetToServer(FOLLOWS_SYNC_OPTIONS);
  }, []);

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
    pushToServer();
    return nextState;
  }, [pushToServer]);

  const removeFollows = useCallback((slugs: readonly string[]): void => {
    if (slugs.length === 0) return;
    followsStore.mutate((prev) => {
      const next = new Set(prev);
      let changed = false;
      for (const slug of slugs) {
        if (next.delete(slug)) changed = true;
      }
      return changed ? next : prev;
    });
    pushToServer();
  }, [pushToServer]);

  return { followedSlugs, isFollowing, toggleFollow, removeFollows };
}
