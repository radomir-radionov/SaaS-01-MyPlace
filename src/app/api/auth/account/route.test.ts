import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  createClient: vi.fn(),
  getSessionUser: vi.fn(),
  getSupabaseAdmin: vi.fn(),
  signOut: vi.fn(),
  deleteUser: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("@/shared/lib/supabase/auth/server", () => ({
  createClient: mocks.createClient,
}));
vi.mock("@/domains/auth/server/get-session-user", () => ({
  getSessionUser: mocks.getSessionUser,
}));
vi.mock("@/shared/lib/supabase/supabase-server", () => ({
  getSupabaseAdmin: mocks.getSupabaseAdmin,
}));

import { DELETE } from "./route";

const sessionUser = { id: "user-1", email: "user@example.com" };

describe("DELETE /api/auth/account", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.cookies.mockResolvedValue({});
    mocks.getSessionUser.mockResolvedValue(sessionUser);
    mocks.signOut.mockResolvedValue({ error: null });
    mocks.deleteUser.mockResolvedValue({ error: null });
    mocks.createClient.mockReturnValue({
      auth: { signOut: mocks.signOut },
    });
    mocks.getSupabaseAdmin.mockReturnValue({
      auth: { admin: { deleteUser: mocks.deleteUser } },
    });
  });

  test("returns 401 without session", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    const response = await DELETE();
    expect(response.status).toBe(401);
  });

  test("returns 500 when admin client is unavailable", async () => {
    mocks.getSupabaseAdmin.mockReturnValue(null);
    const response = await DELETE();
    expect(response.status).toBe(500);
  });

  test("returns 500 when sign-out fails", async () => {
    mocks.signOut.mockResolvedValue({ error: { message: "Sign-out failed" } });
    const response = await DELETE();
    expect(response.status).toBe(500);
  });

  test("returns 500 when delete user fails", async () => {
    mocks.deleteUser.mockResolvedValue({
      error: { message: "Delete failed" },
    });
    const response = await DELETE();
    expect(response.status).toBe(500);
  });

  test("deletes account after global sign-out", async () => {
    const response = await DELETE();
    expect(response.status).toBe(200);
    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "global" });
    expect(mocks.deleteUser).toHaveBeenCalledWith("user-1");
  });
});
