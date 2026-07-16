type ConsumerSavedSessionSync = {
  userId: string | null;
  promise: Promise<void> | null;
};

export function createConsumerSavedSessionSync(): ConsumerSavedSessionSync {
  return { userId: null, promise: null };
}

export function clearConsumerSavedSessionSync(state: ConsumerSavedSessionSync): void {
  state.userId = null;
  state.promise = null;
}

export function markConsumerSavedSessionSynced(
  state: ConsumerSavedSessionSync,
  userId: string,
): void {
  state.userId = userId;
  state.promise = Promise.resolve();
}

export function ensureConsumerSavedSessionSync(
  state: ConsumerSavedSessionSync,
  userId: string,
  run: () => Promise<void>,
): void {
  if (state.userId === userId && state.promise) return;

  state.userId = userId;
  state.promise = run().catch(() => {
    if (state.userId === userId) {
      clearConsumerSavedSessionSync(state);
    }
  });
}
