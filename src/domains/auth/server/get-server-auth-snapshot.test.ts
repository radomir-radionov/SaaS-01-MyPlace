import { beforeEach, describe, expect, test, vi } from "vitest";

const { cookiesMock, resolveSnapshotMock } = vi.hoisted(() => ({
  cookiesMock: vi.fn(),
  resolveSnapshotMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: cookiesMock,
}));

vi.mock("@/domains/auth/server/resolve-public-session-user", () => ({
  resolvePublicSessionUserForSnapshot: resolveSnapshotMock,
}));

import { getOptionalAuthSnapshot } from "@/domains/auth/server/get-server-auth-snapshot";

describe("getOptionalAuthSnapshot", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("returns guest snapshot without calling Supabase when no auth cookies", async () => {
    cookiesMock.mockResolvedValue({
      getAll: () => [{ name: "NEXT_LOCALE", value: "en" }],
    });

    const snapshot = await getOptionalAuthSnapshot();

    expect(snapshot.user).toBeNull();
    expect(resolveSnapshotMock).not.toHaveBeenCalled();
  });

  test("resolves session when Supabase auth cookies are present", async () => {
    cookiesMock.mockResolvedValue({
      getAll: () => [{ name: "sb-project-auth-token", value: "token" }],
    });
    resolveSnapshotMock.mockResolvedValue({
      id: "user-1",
      email: "a@example.com",
      role: "client",
      status: "active",
    });

    const snapshot = await getOptionalAuthSnapshot();

    expect(resolveSnapshotMock).toHaveBeenCalledOnce();
    expect(snapshot.user).toMatchObject({ id: "user-1" });
  });
});
