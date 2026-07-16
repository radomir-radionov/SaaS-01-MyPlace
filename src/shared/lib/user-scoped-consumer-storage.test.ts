import { afterEach, describe, expect, test, vi } from "vitest";

import {
  clearBrowserConsumerSavedStateForUser,
  clearBrowserConsumerSavedStateOnSignOut,
  isNewUserConsumerStorageCleanupWindow,
  registerBrowserConsumerSavedStateReset,
  resetConsumerStoreForUserChange,
} from "@/shared/lib/user-scoped-consumer-storage";

function installLocalStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", {
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    removeItem: vi.fn((key: string) => {
      store.delete(key);
    }),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value);
    }),
  });
}

describe("resetConsumerStoreForUserChange", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("does not reset when local storage is already owned by the user", () => {
    installLocalStorage({ "owner-key": "v2:user-1" });
    const reset = vi.fn();

    const changed = resetConsumerStoreForUserChange({
      ownerStorageKey: "owner-key",
      userId: "user-1",
      reset,
    });

    expect(changed).toBe(false);
    expect(reset).not.toHaveBeenCalled();
  });

  test("resets and claims local storage for a different signed-in user", () => {
    installLocalStorage({ "owner-key": "user-1" });
    const reset = vi.fn();

    const changed = resetConsumerStoreForUserChange({
      ownerStorageKey: "owner-key",
      userId: "user-2",
      reset,
    });

    expect(changed).toBe(true);
    expect(reset).toHaveBeenCalledOnce();
    expect(localStorage.setItem).toHaveBeenCalledWith("owner-key", "v2:user-2");
  });

  test("clears browser consumer saved state for a newly signed-up user", () => {
    installLocalStorage({
      "myplace-client-request-items": "[\"service:1:1\"]",
      "myplace-client-favorite-items": "[\"product:1:2\"]",
      "myplace-followed-business-slugs": "[\"demo-salon\"]",
      "myplace-active-request-item": "service:1:1",
    });
    vi.stubGlobal("document", { cookie: "" });

    clearBrowserConsumerSavedStateForUser("user-2");

    expect(localStorage.removeItem).toHaveBeenCalledWith(
      "myplace-client-request-items",
    );
    expect(localStorage.removeItem).toHaveBeenCalledWith(
      "myplace-client-favorite-items",
    );
    expect(localStorage.removeItem).toHaveBeenCalledWith(
      "myplace-followed-business-slugs",
    );
    expect(localStorage.removeItem).toHaveBeenCalledWith(
      "myplace-active-request-item",
    );
    expect(localStorage.setItem).toHaveBeenCalledWith(
      "myplace-client-request-items-user-id",
      "v2:user-2",
    );
  });

  test("resets registered in-memory consumer stores during sign-up cleanup", () => {
    installLocalStorage();
    vi.stubGlobal("document", { cookie: "" });
    const reset = vi.fn();
    registerBrowserConsumerSavedStateReset(reset);

    clearBrowserConsumerSavedStateForUser("user-2");

    expect(reset).toHaveBeenCalledOnce();
  });
});

describe("clearBrowserConsumerSavedStateOnSignOut", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("clears browser consumer saved state and owner keys on sign-out", () => {
    installLocalStorage({
      "myplace-client-request-items": "[\"service:1:1\"]",
      "myplace-client-favorite-items": "[\"product:1:2\"]",
      "myplace-followed-business-slugs": "[\"demo-salon\"]",
      "myplace-active-request-item": "service:1:1",
      "myplace-client-favorite-items-user-id": "v2:user-1",
    });
    vi.stubGlobal("document", { cookie: "" });
    const reset = vi.fn();
    registerBrowserConsumerSavedStateReset(reset);

    clearBrowserConsumerSavedStateOnSignOut();

    expect(reset).toHaveBeenCalledOnce();
    expect(localStorage.removeItem).toHaveBeenCalledWith(
      "myplace-client-favorite-items",
    );
    expect(localStorage.removeItem).toHaveBeenCalledWith(
      "myplace-client-favorite-items-user-id",
    );
  });
});

describe("isNewUserConsumerStorageCleanupWindow", () => {
  test("matches users created within the cleanup window", () => {
    expect(
      isNewUserConsumerStorageCleanupWindow(
        "2026-07-08T12:00:00.000Z",
        new Date("2026-07-08T12:30:00.000Z").getTime(),
      ),
    ).toBe(true);
  });

  test("does not match older users", () => {
    expect(
      isNewUserConsumerStorageCleanupWindow(
        "2026-07-08T10:00:00.000Z",
        new Date("2026-07-08T12:30:00.000Z").getTime(),
      ),
    ).toBe(false);
  });
});
