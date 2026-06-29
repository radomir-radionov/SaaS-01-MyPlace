type Listener = () => void;

/** Stable empty set for SSR — getServerSnapshot must return the same reference every call. */
const SERVER_SNAPSHOT = new Set<string>();

function readPersistedSet(storageKey: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((s): s is string => typeof s === "string"));
  } catch {
    return new Set();
  }
}

function writePersistedSet(storageKey: string, values: Set<string>): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify([...values]));
  } catch {
    // ignore quota / private mode
  }
}

function setsEqual(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const value of a) {
    if (!b.has(value)) return false;
  }
  return true;
}

export type PersistedSetStore = {
  subscribe: (listener: Listener) => () => void;
  getSnapshot: () => Set<string>;
  getServerSnapshot: () => Set<string>;
  mutate: (updater: (prev: Set<string>) => Set<string>) => void;
  replace: (next: Set<string>) => void;
};

type PersistedSetStoreOptions = Readonly<{
  onAfterWrite?: (values: Set<string>) => void;
}>;

/** Syncs localStorage-backed string sets across all hook instances in the tab. */
export function createPersistedSetStore(
  storageKey: string,
  options: PersistedSetStoreOptions = {},
): PersistedSetStore {
  let snapshot =
    typeof window === "undefined" ? SERVER_SNAPSHOT : readPersistedSet(storageKey);
  const listeners = new Set<Listener>();

  const emit = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  const commit = (next: Set<string>) => {
    if (setsEqual(snapshot, next)) return;
    snapshot = next;
    writePersistedSet(storageKey, next);
    options.onAfterWrite?.(next);
    emit();
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot() {
      return snapshot;
    },
    getServerSnapshot() {
      return SERVER_SNAPSHOT;
    },
    mutate(updater) {
      commit(updater(new Set(snapshot)));
    },
    replace(next) {
      commit(new Set(next));
    },
  };
}
