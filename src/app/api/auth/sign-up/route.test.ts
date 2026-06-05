import { beforeEach, describe, expect, test, vi } from "vitest";

import { nextJsonRequest } from "@/test/route-handler-helpers";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  createClient: vi.fn(),
  signUp: vi.fn(),
  upsertUserProfile: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("@/shared/lib/supabase/auth/server", () => ({
  createClient: mocks.createClient,
}));
vi.mock("@/domains/auth/server/user-profile", () => ({
  upsertUserProfile: mocks.upsertUserProfile,
}));

async function loadRoute() {
  vi.resetModules();
  mocks.cookies.mockResolvedValue({});
  mocks.signUp.mockResolvedValue({
    data: { user: { id: "user-1" }, session: null },
    error: null,
  });
  mocks.upsertUserProfile.mockResolvedValue(undefined);
  mocks.createClient.mockReturnValue({
    auth: { signUp: mocks.signUp },
  });
  return import("./route");
}

describe("POST /api/auth/sign-up", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("accepts valid sign-up", async () => {
    const { POST } = await loadRoute();
    const response = await POST(
      nextJsonRequest("/api/auth/sign-up", "POST", {
        name: "Alex",
        email: "alex@example.com",
        password: "password123",
        locale: "en",
        accountKind: "client",
      }),
    );
    expect(response.status).toBe(200);
    expect(mocks.signUp).toHaveBeenCalled();
  });

  test("rejects invalid email", async () => {
    const { POST } = await loadRoute();
    const response = await POST(
      nextJsonRequest("/api/auth/sign-up", "POST", {
        name: "Alex",
        email: "bad",
        password: "password123",
        locale: "en",
        accountKind: "client",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 for invalid JSON", async () => {
    const { POST } = await loadRoute();
    const response = await POST(
      new Request("https://myplace.test/api/auth/sign-up", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 when Supabase sign-up fails", async () => {
    const { POST } = await loadRoute();
    mocks.signUp.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: "User already registered" },
    });
    const response = await POST(
      nextJsonRequest("/api/auth/sign-up", "POST", {
        name: "Alex",
        email: "alex@example.com",
        password: "password123",
        locale: "en",
        accountKind: "client",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns hasSession when Supabase creates a session", async () => {
    const { POST } = await loadRoute();
    mocks.signUp.mockResolvedValue({
      data: { user: { id: "user-1" }, session: { access_token: "tok" } },
      error: null,
    });
    const response = await POST(
      nextJsonRequest("/api/auth/sign-up", "POST", {
        name: "Alex",
        email: "alex@example.com",
        password: "password123",
        locale: "en",
        accountKind: "owner",
      }),
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { hasSession: boolean };
    expect(body.hasSession).toBe(true);
    expect(mocks.upsertUserProfile).toHaveBeenCalledWith("user-1", "owner");
  });

  test("still succeeds when profile upsert fails", async () => {
    const { POST } = await loadRoute();
    mocks.upsertUserProfile.mockRejectedValue(new Error("db down"));
    const response = await POST(
      nextJsonRequest("/api/auth/sign-up", "POST", {
        name: "Alex",
        email: "alex@example.com",
        password: "password123",
        locale: "en",
        accountKind: "client",
      }),
    );
    expect(response.status).toBe(200);
  });
});
