import { beforeEach, describe, expect, test, vi } from "vitest";

import { nextJsonRequest } from "@/test/route-handler-helpers";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  createClient: vi.fn(),
  getSessionUser: vi.fn(),
  assertProfileNotBanned: vi.fn(),
  updateUser: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("@/shared/lib/supabase/auth/server", () => ({
  createClient: mocks.createClient,
}));
vi.mock("@/domains/auth/server/get-session-user", () => ({
  getSessionUser: mocks.getSessionUser,
}));
vi.mock("@/app/api/_lib/business-access-auth", () => ({
  PROFILE_BANNED_CODE: "PROFILE_BANNED",
  assertProfileNotBanned: mocks.assertProfileNotBanned,
}));

import { POST } from "./route";

describe("POST /api/auth/update-password", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.cookies.mockResolvedValue({});
    mocks.assertProfileNotBanned.mockResolvedValue({ ok: true });
    mocks.updateUser.mockResolvedValue({ error: null });
    mocks.createClient.mockReturnValue({
      auth: { updateUser: mocks.updateUser },
    });
  });

  test("returns 401 without session", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    const response = await POST(
      nextJsonRequest("/api/auth/update-password", "POST", {
        password: "newpassword1",
      }),
    );
    expect(response.status).toBe(401);
  });

  test("updates password for signed-in user", async () => {
    mocks.getSessionUser.mockResolvedValue({ id: "user-1", email: "u@example.com" });
    const response = await POST(
      nextJsonRequest("/api/auth/update-password", "POST", {
        password: "newpassword1",
      }),
    );
    expect(response.status).toBe(200);
    expect(mocks.updateUser).toHaveBeenCalledWith({ password: "newpassword1" });
  });

  test("rejects short password", async () => {
    mocks.getSessionUser.mockResolvedValue({ id: "user-1", email: "u@example.com" });
    const response = await POST(
      nextJsonRequest("/api/auth/update-password", "POST", {
        password: "short",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 for invalid JSON", async () => {
    mocks.getSessionUser.mockResolvedValue({ id: "user-1", email: "u@example.com" });
    const response = await POST(
      new Request("https://myplace.test/api/auth/update-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 when Supabase rejects password update", async () => {
    mocks.getSessionUser.mockResolvedValue({ id: "user-1", email: "u@example.com" });
    mocks.updateUser.mockResolvedValue({
      error: { message: "Password too weak" },
    });
    const response = await POST(
      nextJsonRequest("/api/auth/update-password", "POST", {
        password: "newpassword1",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 500 when Supabase password update throws", async () => {
    mocks.getSessionUser.mockResolvedValue({ id: "user-1", email: "u@example.com" });
    mocks.updateUser.mockRejectedValue(new Error("auth unavailable"));
    const response = await POST(
      nextJsonRequest("/api/auth/update-password", "POST", {
        password: "newpassword1",
      }),
    );
    expect(response.status).toBe(500);
  });

  test("returns 403 when profile is banned", async () => {
    mocks.getSessionUser.mockResolvedValue({ id: "user-1", email: "u@example.com" });
    mocks.assertProfileNotBanned.mockResolvedValue({
      ok: false,
      response: Response.json(
        { error: "banned", code: "PROFILE_BANNED" },
        { status: 403 },
      ),
    });
    const response = await POST(
      nextJsonRequest("/api/auth/update-password", "POST", {
        password: "newpassword1",
      }),
    );
    expect(response.status).toBe(403);
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });
});
