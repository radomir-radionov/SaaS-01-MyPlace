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
import { createPersistedSetStore } from "@/shared/lib/create-persisted-set-store";
import { createPersistedValueStore } from "@/shared/lib/create-persisted-value-store";
import { writeRequestCatalogItemKeysCookie } from "@/shared/lib/request-catalog-item-keys-cookie";
import {
  pushConsumerRequestsToServer,
  scheduleConsumerRequestsServerSync,
} from "@/shared/lib/sync-consumer-requests";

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
  const userId = user?.id ?? null;
  const syncedUserRef = useRef<string | null>(null);
  const userIdRef = useRef<string | null>(null);
  userIdRef.current = userId;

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
    if (syncedUserRef.current === userId) return;
    syncedUserRef.current = userId;
    scheduleConsumerRequestsServerSync(requestsSyncStore);
  }, [userId]);

  useEffect(() => {
    writeRequestCatalogItemKeysCookie(keys);
  }, [keys]);

  const pushToServer = useCallback(() => {
    if (!userIdRef.current) return;
    pushConsumerRequestsToServer(requestsSyncStore);
  }, []);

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
    [pushToServer],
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

  const toggleInRequest = useCallback((entry: CatalogueItem): boolean => {
    const key = catalogItemStorageKey(entry);
    let nextState = false;
    requestsStore.mutate((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
        nextState = false;
      } else {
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
  }, [pushToServer]);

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
    toggleInRequest,
    clearRequests,
  };
}
