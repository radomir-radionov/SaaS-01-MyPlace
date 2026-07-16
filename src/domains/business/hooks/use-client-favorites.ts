"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { catalogItemStorageKey } from "@/domains/business/catalog-item-storage-key";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { useOwnedBusinesses } from "@/domains/business/hooks/use-owned-businesses";
import { isOwnCatalogItem } from "@/domains/business/lib/consumer-ownership";
import { createPersistedSetStore } from "@/shared/lib/create-persisted-set-store";
import { writeFavoriteCatalogItemKeysCookie } from "@/shared/lib/favorite-catalog-item-keys-cookie";
import {
  invalidateInFlightConsumerSavedSync,
  pushPersistedSetToServer,
  syncPersistedSetWithServerWithRetry,
  type SyncPersistedSetWithServerOptions,
} from "@/shared/lib/sync-consumer-saved-set";
import {
  FAVORITE_ITEMS_OWNER_STORAGE_KEY,
  isNewUserConsumerStorageCleanupWindow,
  markConsumerStorageOwnerForUser,
  registerBrowserConsumerSavedStateReset,
  resetConsumerStoreForUserChange,
} from "@/shared/lib/user-scoped-consumer-storage";
import {
  clearConsumerSavedSessionSync,
  createConsumerSavedSessionSync,
  ensureConsumerSavedSessionSync,
  markConsumerSavedSessionSynced,
} from "@/domains/business/lib/consumer-saved-session-sync";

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
const baseFavoritesStore = createPersistedSetStore(STORAGE_KEY, {
  onAfterWrite: writeFavoriteCatalogItemKeysCookie,
});

const favoritesStore = {
  ...baseFavoritesStore,
  getSnapshot() {
    const snapshot = baseFavoritesStore.getSnapshot();
    if (typeof window !== "undefined" && snapshot.size > 0) {
      writeFavoriteCatalogItemKeysCookie(snapshot);
    }
    return snapshot;
  },
};

registerBrowserConsumerSavedStateReset(() => {
  favoritesStore.replace(new Set());
});

const FAVORITES_SYNC_OPTIONS: SyncPersistedSetWithServerOptions = {
  store: favoritesStore,
  endpoint: "/consumer/favorites",
  bodyKey: "keys" as const,
  preserveLocalOrder: true,
};

/** Pulls favorite item keys from the server into the browser store (e.g. right after sign-in). */
export function pullClientFavoritesFromServer(): Promise<void> {
  return syncPersistedSetWithServerWithRetry(FAVORITES_SYNC_OPTIONS);
}

const favoritesSessionSync = createConsumerSavedSessionSync();

async function syncFavoritesForUser(
  userId: string,
  userCreatedAt: string | undefined,
): Promise<void> {
  const resetLocalState = resetConsumerStoreForUserChange({
    ownerStorageKey: FAVORITE_ITEMS_OWNER_STORAGE_KEY,
    userId,
    reset: () => favoritesStore.replace(new Set()),
  });
  if (
    resetLocalState &&
    isNewUserConsumerStorageCleanupWindow(userCreatedAt)
  ) {
    pushPersistedSetToServer(FAVORITES_SYNC_OPTIONS);
    return;
  }
  await syncPersistedSetWithServerWithRetry(FAVORITES_SYNC_OPTIONS);
}

/** Seeds the in-memory store from RSC so sidebar counts are correct on first paint. */
export function seedClientFavoritesStore(
  keys: readonly string[],
  userId: string,
): void {
  invalidateInFlightConsumerSavedSync();
  markConsumerStorageOwnerForUser(FAVORITE_ITEMS_OWNER_STORAGE_KEY, userId);
  favoritesStore.replace(new Set(keys));
  markConsumerSavedSessionSynced(favoritesSessionSync, userId);
}

/** Client favorites for catalog services/products (synced across devices when signed in). */
export function useClientFavorites() {
  const { data: user } = useCurrentUser();
  const { businessIds: ownedBusinessIds } = useOwnedBusinesses();
  const userId = user?.id ?? null;
  const userCreatedAt = user?.created_at;

  const keys = useSyncExternalStore(
    favoritesStore.subscribe,
    favoritesStore.getSnapshot,
    favoritesStore.getServerSnapshot,
  );

  // Preserve insertion order so UI can sort by when an item was favorited.
  const itemKeys = useMemo(() => [...keys], [keys]);

  useEffect(() => {
    if (!userId) {
      clearConsumerSavedSessionSync(favoritesSessionSync);
      return;
    }

    ensureConsumerSavedSessionSync(favoritesSessionSync, userId, () =>
      syncFavoritesForUser(userId, userCreatedAt),
    );
  }, [userCreatedAt, userId]);

  useEffect(() => {
    writeFavoriteCatalogItemKeysCookie(keys);
  }, [keys]);

  const pushToServer = useCallback(() => {
    if (!userId) return;
    pushPersistedSetToServer(FAVORITES_SYNC_OPTIONS);
  }, [userId]);

  const isFavorite = useCallback(
    (entry: CatalogueItem) => keys.has(catalogItemStorageKey(entry)),
    [keys],
  );

  const addToFavorites = useCallback((entry: CatalogueItem): boolean => {
    const key = catalogItemStorageKey(entry);
    let added = false;
    favoritesStore.mutate((prev) => {
      if (prev.has(key)) return prev;
      if (isOwnCatalogItem(ownedBusinessIds, entry)) return prev;
      const next = new Set(prev);
      next.add(key);
      added = true;
      return next;
    });
    if (added) pushToServer();
    return added;
  }, [ownedBusinessIds, pushToServer]);

  const removeFromFavorites = useCallback((entry: CatalogueItem): void => {
    const key = catalogItemStorageKey(entry);
    favoritesStore.mutate((prev) => {
      if (!prev.has(key)) return prev;
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
    pushToServer();
  }, [pushToServer]);

  const removeFavoriteKeys = useCallback(
    (keysToRemove: readonly string[]): void => {
      if (keysToRemove.length === 0) return;
      const removalSet = new Set(keysToRemove);
      let removed = false;
      favoritesStore.mutate((prev) => {
        const next = new Set(prev);
        for (const key of removalSet) {
          removed = next.delete(key) || removed;
        }
        return removed ? next : prev;
      });
      if (!removed) return;
      pushToServer();
    },
    [pushToServer],
  );

  const toggleFavorite = useCallback((entry: CatalogueItem): boolean => {
    const key = catalogItemStorageKey(entry);
    let nextState = false;
    favoritesStore.mutate((prev) => {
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
    pushToServer();
    return nextState;
  }, [ownedBusinessIds, pushToServer]);

  const clearFavorites = useCallback(() => {
    favoritesStore.replace(new Set());
    pushToServer();
  }, [pushToServer]);

  return {
    itemKeys,
    isFavorite,
    addToFavorites,
    removeFromFavorites,
    removeFavoriteKeys,
    toggleFavorite,
    clearFavorites,
  };
}
