"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { catalogItemStorageKey } from "@/domains/business/catalog-item-storage-key";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { useOwnedBusinesses } from "@/domains/business/hooks/use-owned-businesses";
import { isOwnCatalogItem } from "@/domains/business/lib/consumer-ownership";
import { createPersistedSetStore } from "@/shared/lib/create-persisted-set-store";
import { createPersistedValueStore } from "@/shared/lib/create-persisted-value-store";
import { writeRequestCatalogItemKeysCookie } from "@/shared/lib/request-catalog-item-keys-cookie";
import {
  pushConsumerRequestsToServer,
  syncConsumerRequestsWithServer,
} from "@/shared/lib/sync-consumer-requests";
import {
  isNewUserConsumerStorageCleanupWindow,
  registerBrowserConsumerSavedStateReset,
  REQUEST_ITEMS_OWNER_STORAGE_KEY,
  resetConsumerStoreForUserChange,
} from "@/shared/lib/user-scoped-consumer-storage";

const STORAGE_KEY = "myplace-client-request-items";
const ACTIVE_STORAGE_KEY = "myplace-active-request-item";
const baseRequestsStore = createPersistedSetStore(STORAGE_KEY, {
  onAfterWrite: writeRequestCatalogItemKeysCookie,
});

const requestsStore = {
  ...baseRequestsStore,
  getSnapshot() {
    const snapshot = baseRequestsStore.getSnapshot();
    if (typeof window !== "undefined" && snapshot.size > 0) {
      writeRequestCatalogItemKeysCookie(snapshot);
    }
    return snapshot;
  },
};
const activeRequestStore = createPersistedValueStore(ACTIVE_STORAGE_KEY);

registerBrowserConsumerSavedStateReset(() => {
  requestsStore.replace(new Set());
  activeRequestStore.set(null);
});

const requestsSyncStore = {
  getKeysSnapshot: () => requestsStore.getSnapshot(),
  replaceKeys: (next: Set<string>) => {
    requestsStore.replace(next);
  },
  getActiveSnapshot: () => activeRequestStore.getSnapshot(),
  setActive: (next: string | null) => {
    activeRequestStore.set(next);
  },
};

/** Active request lines for catalog services/products (synced across devices when signed in). */
export function useClientRequests() {
  const { data: user } = useCurrentUser();
  const { businessIds: ownedBusinessIds } = useOwnedBusinesses();
  const userId = user?.id ?? null;
  const userCreatedAt = user?.created_at;
  const syncedUserRef = useRef<string | null>(null);

  const keys = useSyncExternalStore(
    requestsStore.subscribe,
    requestsStore.getSnapshot,
    requestsStore.getServerSnapshot,
  );

  const activeItemKey = useSyncExternalStore(
    activeRequestStore.subscribe,
    activeRequestStore.getSnapshot,
    activeRequestStore.getServerSnapshot,
  );

  const itemKeys = useMemo(
    () => [...keys].sort((a, b) => a.localeCompare(b)),
    [keys],
  );

  useEffect(() => {
    if (!userId) {
      syncedUserRef.current = null;
      return;
    }
    const resetLocalState = resetConsumerStoreForUserChange({
      ownerStorageKey: REQUEST_ITEMS_OWNER_STORAGE_KEY,
      userId,
      reset: () => {
        requestsStore.replace(new Set());
        activeRequestStore.set(null);
      },
    });
    if (syncedUserRef.current === userId) return;

    let cancelled = false;
    void (async () => {
      try {
        if (
          resetLocalState &&
          isNewUserConsumerStorageCleanupWindow(userCreatedAt)
        ) {
          pushConsumerRequestsToServer(requestsSyncStore);
        } else {
          await syncConsumerRequestsWithServer(requestsSyncStore);
        }
        if (!cancelled) syncedUserRef.current = userId;
      } catch {
        // Retries exhausted; leave syncedUserRef unset so a remount can retry.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userCreatedAt, userId]);

  useEffect(() => {
    writeRequestCatalogItemKeysCookie(keys);
  }, [keys]);

  const pushToServer = useCallback(() => {
    if (!userId) return;
    pushConsumerRequestsToServer(requestsSyncStore);
  }, [userId]);

  const isInRequest = useCallback(
    (entry: CatalogueItem) => keys.has(catalogItemStorageKey(entry)),
    [keys],
  );

  const setActiveRequest = useCallback((entryOrKey: CatalogueItem | string) => {
    const key =
      typeof entryOrKey === "string"
        ? entryOrKey
        : catalogItemStorageKey(entryOrKey);
    activeRequestStore.set(key);
    pushToServer();
  }, [pushToServer]);

  const clearActiveRequest = useCallback(() => {
    activeRequestStore.set(null);
    pushToServer();
  }, [pushToServer]);

  const addToRequest = useCallback(
    (entry: CatalogueItem): boolean => {
      const key = catalogItemStorageKey(entry);
      let added = false;
      requestsStore.mutate((prev) => {
        if (prev.has(key)) return prev;
        if (isOwnCatalogItem(ownedBusinessIds, entry)) return prev;
        const next = new Set(prev);
        next.add(key);
        added = true;
        return next;
      });
      if (added) {
        activeRequestStore.set(key);
        pushToServer();
      }
      return added;
    },
    [ownedBusinessIds, pushToServer],
  );

  const removeFromRequest = useCallback((entry: CatalogueItem): void => {
    const key = catalogItemStorageKey(entry);
    requestsStore.mutate((prev) => {
      if (!prev.has(key)) return prev;
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
    if (activeRequestStore.getSnapshot() === key) {
      activeRequestStore.set(null);
    }
    pushToServer();
  }, [pushToServer]);

  const removeRequestKeys = useCallback(
    (keysToRemove: readonly string[]): void => {
      if (keysToRemove.length === 0) return;
      const removalSet = new Set(keysToRemove);
      let removed = false;
      requestsStore.mutate((prev) => {
        const next = new Set(prev);
        for (const key of removalSet) {
          removed = next.delete(key) || removed;
        }
        return removed ? next : prev;
      });
      if (!removed) return;
      if (activeRequestStore.getSnapshot() != null) {
        const activeKey = activeRequestStore.getSnapshot();
        if (activeKey != null && removalSet.has(activeKey)) {
          activeRequestStore.set(null);
        }
      }
      pushToServer();
    },
    [pushToServer],
  );

  const toggleInRequest = useCallback((entry: CatalogueItem): boolean => {
    const key = catalogItemStorageKey(entry);
    let nextState = false;
    requestsStore.mutate((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
        nextState = false;
      } else {
        if (isOwnCatalogItem(ownedBusinessIds, entry)) return prev;
        next.add(key);
        nextState = true;
      }
      return next;
    });
    if (nextState) {
      activeRequestStore.set(key);
    } else if (activeRequestStore.getSnapshot() === key) {
      activeRequestStore.set(null);
    }
    pushToServer();
    return nextState;
  }, [ownedBusinessIds, pushToServer]);

  const clearRequests = useCallback(() => {
    requestsStore.replace(new Set());
    activeRequestStore.set(null);
    pushToServer();
  }, [pushToServer]);

  return {
    itemKeys,
    activeItemKey,
    isInRequest,
    setActiveRequest,
    clearActiveRequest,
    addToRequest,
    removeFromRequest,
    removeRequestKeys,
    toggleInRequest,
    clearRequests,
  };
}
