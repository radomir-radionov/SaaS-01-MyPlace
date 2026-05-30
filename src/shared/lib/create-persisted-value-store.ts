type Listener = () => void;

/** Stable null for SSR — getServerSnapshot must return the same reference every call. */
const SERVER_SNAPSHOT: string | null = null;

function readPersistedValue(storageKey: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(storageKey);
    return typeof raw === "string" && raw.length > 0 ? raw : null;
  } catch {
    return null;
  }
}

function writePersistedValue(storageKey: string, value: string | null): void {
  try {
    if (value == null) {
      localStorage.removeItem(storageKey);
    } else {
      localStorage.setItem(storageKey, value);
    }
  } catch {
    // ignore quota / private mode
  }
}

export type PersistedValueStore = {
  subscribe: (listener: Listener) => () => void;
  getSnapshot: () => string | null;
  getServerSnapshot: () => string | null;
  set: (value: string | null) => void;
};

/** Syncs a localStorage-backed string value across all hook instances in the tab. */
export function createPersistedValueStore(
  storageKey: string,
): PersistedValueStore {
  let snapshot =
    typeof window === "undefined" ? SERVER_SNAPSHOT : readPersistedValue(storageKey);
  const listeners = new Set<Listener>();

  const emit = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  const commit = (next: string | null) => {
    if (snapshot === next) return;
    snapshot = next;
    writePersistedValue(storageKey, next);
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
    set(value) {
      commit(value);
    },
  };
}
