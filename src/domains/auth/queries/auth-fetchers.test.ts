import { afterEach, describe, expect, test, vi } from "vitest";

import {
  AuthMeFetchError,
  fetchAuthMe,
} from "@/domains/auth/queries/auth-fetchers";

describe("fetchAuthMe", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("returns user from a successful response", async () => {
    const user = {
      id: "user-1",
      email: "user@example.com",
      user_metadata: {},
      created_at: "2026-01-01T00:00:00.000Z",
      role: "client" as const,
      subscriptionTier: "free" as const,
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ user }),
      }),
    );

    await expect(fetchAuthMe()).resolves.toEqual(user);
  });

  test("returns null for a signed-out session", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ user: null }),
      }),
    );

    await expect(fetchAuthMe()).resolves.toBeNull();
  });

  test("throws on non-ok responses so cached user is preserved", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      }),
    );

    await expect(fetchAuthMe()).rejects.toBeInstanceOf(AuthMeFetchError);
  });

  test("throws on network errors so cached user is preserved", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("network down")),
    );

    await expect(fetchAuthMe()).rejects.toBeInstanceOf(AuthMeFetchError);
  });
});
