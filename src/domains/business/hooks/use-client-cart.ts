"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { catalogItemStorageKey } from "@/domains/business/catalog-item-storage-key";
import { createPersistedSetStore } from "@/shared/lib/create-persisted-set-store";

const STORAGE_KEY = "myplace-client-cart-items";
const cartStore = createPersistedSetStore(STORAGE_KEY);

/** Client cart lines for catalog services/products (localStorage until API exists). */
export function useClientCart() {
  const keys = useSyncExternalStore(
    cartStore.subscribe,
    cartStore.getSnapshot,
    cartStore.getServerSnapshot,
  );

  const itemKeys = useMemo(
    () => [...keys].sort((a, b) => a.localeCompare(b)),
    [keys],
  );

  const isInCart = useCallback(
    (entry: CatalogueItem) => keys.has(catalogItemStorageKey(entry)),
    [keys],
  );

  const addToCart = useCallback((entry: CatalogueItem): boolean => {
    const key = catalogItemStorageKey(entry);
    let added = false;
    cartStore.mutate((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      added = true;
      return next;
    });
    return added;
  }, []);

  const removeFromCart = useCallback((entry: CatalogueItem): void => {
    const key = catalogItemStorageKey(entry);
    cartStore.mutate((prev) => {
      if (!prev.has(key)) return prev;
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
  }, []);

  const toggleInCart = useCallback((entry: CatalogueItem): boolean => {
    const key = catalogItemStorageKey(entry);
    let nextState = false;
    cartStore.mutate((prev) => {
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
    return nextState;
  }, []);

  const clearCart = useCallback(() => {
    cartStore.replace(new Set());
  }, []);

  return {
    itemKeys,
    isInCart,
    addToCart,
    removeFromCart,
    toggleInCart,
    clearCart,
  };
}
