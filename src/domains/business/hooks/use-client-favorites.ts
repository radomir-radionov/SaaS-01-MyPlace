"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { catalogItemStorageKey } from "@/domains/business/catalog-item-storage-key";
import { createPersistedSetStore } from "@/shared/lib/create-persisted-set-store";

const LEGACY_STORAGE_KEY = "myplace-client-cart-items";
const STORAGE_KEY = "myplace-client-favorite-items";

function migrateLegacyFavoritesStorage(): void {
  if (typeof window === "undefined") return;
  try {
    if (localStorage.getItem(STORAGE_KEY)) return;
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!legacy) return;
    localStorage.setItem(STORAGE_KEY, legacy);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // ignore quota / private mode
  }
}

migrateLegacyFavoritesStorage();
const favoritesStore = createPersistedSetStore(STORAGE_KEY);

/** Client favorites for catalog services/products (localStorage until API exists). */
export function useClientFavorites() {
  const keys = useSyncExternalStore(
    favoritesStore.subscribe,
    favoritesStore.getSnapshot,
    favoritesStore.getServerSnapshot,
  );

  // Preserve insertion order so UI can sort by when an item was favorited.
  const itemKeys = useMemo(() => [...keys], [keys]);

  const isFavorite = useCallback(
    (entry: CatalogueItem) => keys.has(catalogItemStorageKey(entry)),
    [keys],
  );

  const addToFavorites = useCallback((entry: CatalogueItem): boolean => {
    const key = catalogItemStorageKey(entry);
    let added = false;
    favoritesStore.mutate((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      added = true;
      return next;
    });
    return added;
  }, []);

  const removeFromFavorites = useCallback((entry: CatalogueItem): void => {
    const key = catalogItemStorageKey(entry);
    favoritesStore.mutate((prev) => {
      if (!prev.has(key)) return prev;
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
  }, []);

  const toggleFavorite = useCallback((entry: CatalogueItem): boolean => {
    const key = catalogItemStorageKey(entry);
    let nextState = false;
    favoritesStore.mutate((prev) => {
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

  const clearFavorites = useCallback(() => {
    favoritesStore.replace(new Set());
  }, []);

  return {
    itemKeys,
    isFavorite,
    addToFavorites,
    removeFromFavorites,
    toggleFavorite,
    clearFavorites,
  };
}
