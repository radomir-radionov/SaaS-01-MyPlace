import type { PersistedSetStore } from "@/shared/lib/create-persisted-set-store";
import { ApiError, fetchAPI } from "@/shared/lib/api/fetch-api";

type MergeSetsOptions = Readonly<{
  localKeys: Iterable<string>;
  remoteKeys: Iterable<string>;
  preserveLocalOrder?: boolean;
}>;

/** Union local + remote keys; local order first when preserveLocalOrder is true. */
export function mergeConsumerKeySets({
  localKeys,
  remoteKeys,
  preserveLocalOrder = false,
}: MergeSetsOptions): string[] {
  const remote = new Set(remoteKeys);
  if (!preserveLocalOrder) {
    return [...remote];
  }

  const merged: string[] = [];
  const seen = new Set<string>();
  for (const key of localKeys) {
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(key);
  }
  for (const key of remote) {
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(key);
  }
  return merged;
}

export function setsEqualStrings(a: Iterable<string>, b: Iterable<string>): boolean {
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size !== setB.size) return false;
  for (const value of setA) {
    if (!setB.has(value)) return false;
  }
  return true;
}

export type SyncPersistedSetWithServerOptions = Readonly<{
  store: PersistedSetStore;
  endpoint: string;
  bodyKey: "keys" | "slugs";
  preserveLocalOrder?: boolean;
  sortMerged?: (values: string[]) => string[];
}>;

const RETRYABLE_SYNC_STATUSES = new Set([401, 429, 500, 502, 503, 504]);

function isRetryableSyncError(error: unknown): boolean {
  if (error instanceof ApiError) {
    return RETRYABLE_SYNC_STATUSES.has(error.status);
  }
  return true;
}

function syncRetryDelayMs(attempt: number): number {
  return Math.min(250 * 2 ** attempt, 4_000);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

let syncGeneration = 0;

/** Aborts in-flight pull/merge so a stale GET cannot overwrite freshly seeded local state. */
export function invalidateInFlightConsumerSavedSync(): void {
  syncGeneration += 1;
}

/** Pulls remote saved values, merges with local, and PUTs when needed. */
export async function syncPersistedSetWithServer({
  store,
  endpoint,
  bodyKey,
  preserveLocalOrder = false,
  sortMerged,
}: SyncPersistedSetWithServerOptions): Promise<void> {
  const generation = ++syncGeneration;

  const localSnapshotAtStart = store.getSnapshot();
  const remotePayload = await fetchAPI<Record<string, string[]>>(
    endpoint,
    { method: "GET" },
  );
  if (generation !== syncGeneration) return;

  // Re-read after await — local removals must not be re-merged from remote.
  const localSnapshot = store.getSnapshot();
  const removedDuringSync = new Set(
    [...localSnapshotAtStart].filter((key) => !localSnapshot.has(key)),
  );
  const remoteKeys = (remotePayload[bodyKey] ?? []).filter(
    (key) => !removedDuringSync.has(key),
  );
  let merged = mergeConsumerKeySets({
    localKeys: localSnapshot,
    remoteKeys,
    preserveLocalOrder,
  });
  if (sortMerged) {
    merged = sortMerged(merged);
  }

  const remoteOnly = !setsEqualStrings(localSnapshot, remoteKeys);
  const needsUpload =
    remoteOnly || !setsEqualStrings(merged, remoteKeys);
  const needsLocalReplace = !setsEqualStrings(localSnapshot, merged);

  if (needsUpload) {
    const saved = await fetchAPI<Record<string, string[]>>(endpoint, {
      method: "PUT",
      body: JSON.stringify({ [bodyKey]: merged }),
    });
    if (generation !== syncGeneration) return;
    merged = saved[bodyKey] ?? merged;
  }

  if (generation !== syncGeneration) return;

  if (needsLocalReplace || needsUpload) {
    store.replace(new Set(merged));
  }
}

/** Retries transient auth/network failures so sidebar counts hydrate soon after sign-in. */
export async function syncPersistedSetWithServerWithRetry(
  options: SyncPersistedSetWithServerOptions,
  maxAttempts = 5,
): Promise<void> {
  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      await syncPersistedSetWithServer(options);
      return;
    } catch (error) {
      lastError = error;
      if (!isRetryableSyncError(error) || attempt === maxAttempts - 1) {
        throw error;
      }
      await sleep(syncRetryDelayMs(attempt));
    }
  }
  throw lastError;
}

export function schedulePersistedSetServerSync(
  options: SyncPersistedSetWithServerOptions,
): void {
  void syncPersistedSetWithServerWithRetry(options).catch(() => {
    // Local state remains usable; next sign-in or mutation retries sync.
  });
}

export function pushPersistedSetToServer(
  options: SyncPersistedSetWithServerOptions,
): void {
  // Invalidate in-flight pull/merge so a stale GET cannot re-add removed values.
  syncGeneration += 1;

  const snapshot = options.store.getSnapshot();
  const values = options.sortMerged
    ? options.sortMerged([...snapshot])
    : [...snapshot];

  void fetchAPI<Record<string, string[]>>(options.endpoint, {
    method: "PUT",
    body: JSON.stringify({ [options.bodyKey]: values }),
  }).catch(() => {
    // Optimistic local state stays; user can refresh to reconcile.
  });
}
