import type { PersistedSetStore } from "@/shared/lib/create-persisted-set-store";
import { fetchAPI } from "@/domains/business/queries/api-client";
import {
  mergeConsumerKeySets,
  setsEqualStrings,
} from "@/shared/lib/sync-consumer-saved-set";

type RequestStoreSnapshot = Readonly<{
  keys: Set<string>;
  activeItemKey: string | null;
}>;

type RequestStore = Readonly<{
  getKeysSnapshot: () => Set<string>;
  replaceKeys: (next: Set<string>) => void;
  getActiveSnapshot: () => string | null;
  setActive: (next: string | null) => void;
}>;

let syncGeneration = 0;

function normalizeActiveKey(
  keys: readonly string[],
  activeItemKey: string | null,
): string | null {
  return activeItemKey != null && keys.includes(activeItemKey)
    ? activeItemKey
    : null;
}

/** Pulls remote requests, merges keys with local, and PUTs when needed. */
export async function syncConsumerRequestsWithServer(
  store: RequestStore,
): Promise<void> {
  const generation = ++syncGeneration;

  const localKeysAtStart = store.getKeysSnapshot();

  const remotePayload = await fetchAPI<{
    keys: string[];
    activeItemKey: string | null;
  }>("/consumer/requests", { method: "GET" });
  if (generation !== syncGeneration) return;

  // Re-read after await — local mutations (e.g. remove) must win over stale remote.
  const localKeys = store.getKeysSnapshot();
  const localActive = store.getActiveSnapshot();
  const removedDuringSync = new Set(
    [...localKeysAtStart].filter((key) => !localKeys.has(key)),
  );
  const remoteKeys = remotePayload.keys.filter(
    (key) => !removedDuringSync.has(key),
  );

  const mergedKeys = mergeConsumerKeySets({
    localKeys,
    remoteKeys,
    preserveLocalOrder: true,
  });
  const mergedActive = normalizeActiveKey(
    mergedKeys,
    localActive ?? remotePayload.activeItemKey,
  );

  const needsUpload =
    !setsEqualStrings(localKeys, remotePayload.keys) ||
    !setsEqualStrings(mergedKeys, remotePayload.keys) ||
    mergedActive !== remotePayload.activeItemKey;
  const needsLocalReplace =
    !setsEqualStrings(localKeys, mergedKeys) ||
    localActive !== mergedActive;

  let savedKeys = mergedKeys;
  let savedActive = mergedActive;

  if (needsUpload) {
    const saved = await fetchAPI<{
      keys: string[];
      activeItemKey: string | null;
    }>("/consumer/requests", {
      method: "PUT",
      body: JSON.stringify({
        keys: mergedKeys,
        activeItemKey: mergedActive,
      }),
    });
    if (generation !== syncGeneration) return;
    savedKeys = saved.keys;
    savedActive = saved.activeItemKey;
  }

  if (generation !== syncGeneration) return;

  if (needsLocalReplace || needsUpload) {
    store.replaceKeys(new Set(savedKeys));
    store.setActive(savedActive);
  }
}

export function scheduleConsumerRequestsServerSync(store: RequestStore): void {
  void syncConsumerRequestsWithServer(store).catch(() => {
    // Local state remains usable.
  });
}

export function pushConsumerRequestsToServer(
  store: RequestStore,
): void {
  // Invalidate in-flight pull/merge so a stale GET cannot re-add removed keys.
  syncGeneration += 1;

  const keys = [...store.getKeysSnapshot()].sort((a, b) => a.localeCompare(b));
  const activeItemKey = normalizeActiveKey(keys, store.getActiveSnapshot());

  void fetchAPI<{ keys: string[]; activeItemKey: string | null }>(
    "/consumer/requests",
    {
      method: "PUT",
      body: JSON.stringify({ keys, activeItemKey }),
    },
  ).catch(() => {
    // Optimistic local state stays.
  });
}

export type { PersistedSetStore };
