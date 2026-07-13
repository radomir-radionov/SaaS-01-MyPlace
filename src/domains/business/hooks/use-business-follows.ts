"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { useOwnedBusinesses } from "@/domains/business/hooks/use-owned-businesses";
import { isOwnBusinessSlug } from "@/domains/business/lib/consumer-ownership";
import { createPersistedSetStore } from "@/shared/lib/create-persisted-set-store";
import { writeFollowedBusinessSlugsCookie } from "@/shared/lib/followed-business-slugs-cookie";
import {
  pushPersistedSetToServer,
  schedulePersistedSetServerSync,
} from "@/shared/lib/sync-consumer-saved-set";
import {
  FOLLOWED_SLUGS_OWNER_STORAGE_KEY,
  isNewUserConsumerStorageCleanupWindow,
  registerBrowserConsumerSavedStateReset,
  resetConsumerStoreForUserChange,
} from "@/shared/lib/user-scoped-consumer-storage";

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

registerBrowserConsumerSavedStateReset(() => {
  followsStore.replace(new Set());
});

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
  const { slugs: ownedSlugs } = useOwnedBusinesses();
  const userId = user?.id ?? null;
  const userCreatedAt = user?.created_at;
  const syncedUserRef = useRef<string | null>(null);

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
    const resetLocalState = resetConsumerStoreForUserChange({
      ownerStorageKey: FOLLOWED_SLUGS_OWNER_STORAGE_KEY,
      userId,
      reset: () => followsStore.replace(new Set()),
    });
    if (syncedUserRef.current === userId) return;
    syncedUserRef.current = userId;
    if (
      resetLocalState &&
      isNewUserConsumerStorageCleanupWindow(userCreatedAt)
    ) {
      pushPersistedSetToServer(FOLLOWS_SYNC_OPTIONS);
      return;
    }
    schedulePersistedSetServerSync(FOLLOWS_SYNC_OPTIONS);
  }, [userCreatedAt, userId]);

  useEffect(() => {
    writeFollowedBusinessSlugsCookie(slugs);
  }, [slugs]);

  const pushToServer = useCallback(() => {
    if (!userId) return;
    pushPersistedSetToServer(FOLLOWS_SYNC_OPTIONS);
  }, [userId]);

  const isFollowing = useCallback((slug: string) => slugs.has(slug), [slugs]);

  const toggleFollow = useCallback((slug: string): boolean => {
    let nextState = false;
    followsStore.mutate((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) {
        next.delete(slug);
        nextState = false;
      } else {
        if (isOwnBusinessSlug(ownedSlugs, slug)) return prev;
        next.add(slug);
        nextState = true;
      }
      return next;
    });
    pushToServer();
    return nextState;
  }, [ownedSlugs, pushToServer]);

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
