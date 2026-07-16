import { FAVORITE_CATALOG_ITEM_KEYS_COOKIE } from "@/shared/lib/favorite-catalog-item-keys-cookie";
import { FOLLOWED_BUSINESS_SLUGS_COOKIE } from "@/shared/lib/followed-business-slugs-cookie";
import { REQUEST_CATALOG_ITEM_KEYS_COOKIE } from "@/shared/lib/request-catalog-item-keys-cookie";

export const REQUEST_ITEMS_OWNER_STORAGE_KEY =
  "myplace-client-request-items-user-id";
export const FAVORITE_ITEMS_OWNER_STORAGE_KEY =
  "myplace-client-favorite-items-user-id";
export const FOLLOWED_SLUGS_OWNER_STORAGE_KEY =
  "myplace-followed-business-slugs-user-id";
export const ACTIVE_REQUEST_ITEM_STORAGE_KEY = "myplace-active-request-item";
const CONSUMER_STORAGE_OWNER_VERSION = "v2";
const NEW_USER_CLEANUP_WINDOW_MS = 60 * 60 * 1000;
const browserConsumerSavedStateResetters = new Set<() => void>();

type ResetConsumerStoreForUserChangeOptions = Readonly<{
  ownerStorageKey: string;
  userId: string;
  reset: () => void;
}>;

export function registerBrowserConsumerSavedStateReset(reset: () => void): void {
  browserConsumerSavedStateResetters.add(reset);
}

/** Marks browser consumer stores as owned by the signed-in user (prevents sign-in wipe). */
export function markConsumerStorageOwnerForUser(
  ownerStorageKey: string,
  userId: string,
): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(
      ownerStorageKey,
      `${CONSUMER_STORAGE_OWNER_VERSION}:${userId}`,
    );
  } catch {
    // Ignore quota / private mode.
  }
}

export function markAllConsumerSavedStateOwnersForUser(userId: string): void {
  markConsumerStorageOwnerForUser(REQUEST_ITEMS_OWNER_STORAGE_KEY, userId);
  markConsumerStorageOwnerForUser(FAVORITE_ITEMS_OWNER_STORAGE_KEY, userId);
  markConsumerStorageOwnerForUser(FOLLOWED_SLUGS_OWNER_STORAGE_KEY, userId);
}

/**
 * Consumer saved-state stores are browser-backed, but their data belongs to the
 * signed-in user. Reset local state before syncing when a different account uses
 * the same browser tab.
 */
export function resetConsumerStoreForUserChange({
  ownerStorageKey,
  userId,
  reset,
}: ResetConsumerStoreForUserChangeOptions): boolean {
  if (typeof window === "undefined") return false;

  try {
    const ownerValue = `${CONSUMER_STORAGE_OWNER_VERSION}:${userId}`;
    const previousUserId = localStorage.getItem(ownerStorageKey);
    if (previousUserId === ownerValue) return false;

    reset();
    localStorage.setItem(ownerStorageKey, ownerValue);
    return true;
  } catch {
    return false;
  }
}

function clearCookie(name: string): void {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
}

/** Clears browser-mirrored consumer state when the session ends (sign-out or guest browse). */
export function clearBrowserConsumerSavedStateOnSignOut(): void {
  if (typeof window === "undefined") return;

  for (const reset of browserConsumerSavedStateResetters) {
    try {
      reset();
    } catch {
      // Keep clearing the rest of the browser state.
    }
  }

  try {
    localStorage.removeItem(REQUEST_CATALOG_ITEM_KEYS_COOKIE);
    localStorage.removeItem(FAVORITE_CATALOG_ITEM_KEYS_COOKIE);
    localStorage.removeItem(FOLLOWED_BUSINESS_SLUGS_COOKIE);
    localStorage.removeItem(ACTIVE_REQUEST_ITEM_STORAGE_KEY);
    localStorage.removeItem(REQUEST_ITEMS_OWNER_STORAGE_KEY);
    localStorage.removeItem(FAVORITE_ITEMS_OWNER_STORAGE_KEY);
    localStorage.removeItem(FOLLOWED_SLUGS_OWNER_STORAGE_KEY);
  } catch {
    // Ignore quota / private mode.
  }

  clearCookie(REQUEST_CATALOG_ITEM_KEYS_COOKIE);
  clearCookie(FAVORITE_CATALOG_ITEM_KEYS_COOKIE);
  clearCookie(FOLLOWED_BUSINESS_SLUGS_COOKIE);
}

/** Clears browser-mirrored consumer state before a newly signed-up user enters the shell. */
export function clearBrowserConsumerSavedStateForUser(userId: string): void {
  if (typeof window === "undefined") return;

  clearBrowserConsumerSavedStateOnSignOut();

  try {
    const ownerValue = `${CONSUMER_STORAGE_OWNER_VERSION}:${userId}`;
    localStorage.setItem(REQUEST_ITEMS_OWNER_STORAGE_KEY, ownerValue);
    localStorage.setItem(FAVORITE_ITEMS_OWNER_STORAGE_KEY, ownerValue);
    localStorage.setItem(FOLLOWED_SLUGS_OWNER_STORAGE_KEY, ownerValue);
  } catch {
    // Ignore quota / private mode.
  }
}

export function isNewUserConsumerStorageCleanupWindow(
  createdAt: string | undefined,
  nowMs = Date.now(),
): boolean {
  if (!createdAt) return false;
  const createdAtMs = new Date(createdAt).getTime();
  if (!Number.isFinite(createdAtMs)) return false;
  return nowMs - createdAtMs >= 0 && nowMs - createdAtMs <= NEW_USER_CLEANUP_WINDOW_MS;
}
