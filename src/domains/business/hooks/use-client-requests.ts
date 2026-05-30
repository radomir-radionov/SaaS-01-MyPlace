"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { catalogItemStorageKey } from "@/domains/business/catalog-item-storage-key";
import { createPersistedSetStore } from "@/shared/lib/create-persisted-set-store";
import { createPersistedValueStore } from "@/shared/lib/create-persisted-value-store";

const STORAGE_KEY = "myplace-client-request-items";
const ACTIVE_STORAGE_KEY = "myplace-active-request-item";
const requestsStore = createPersistedSetStore(STORAGE_KEY);
const activeRequestStore = createPersistedValueStore(ACTIVE_STORAGE_KEY);

/** Active request lines for catalog services/products (localStorage until API exists). */
export function useClientRequests() {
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
  }, []);

  const clearActiveRequest = useCallback(() => {
    activeRequestStore.set(null);
  }, []);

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
      }
      return added;
    },
    [],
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
  }, []);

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
    return nextState;
  }, []);

  const clearRequests = useCallback(() => {
    requestsStore.replace(new Set());
    activeRequestStore.set(null);
  }, []);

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
