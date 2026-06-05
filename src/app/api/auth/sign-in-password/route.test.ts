import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  createClient: vi.fn(),
  isSupabaseAuthConfigured: vi.fn(),
  signInWithPassword: vi.fn(),
  getUser: vi.fn(),
  getOrCreateUserProfile: vi.fn(),
  readRoleFromUserMetadata: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: mocks.cookies,
}));

vi.mock("@/shared/lib/supabase/auth/server", () => ({
  createClient: mocks.createClient,
  isSupabaseAuthConfigured: mocks.isSupabaseAuthConfigured,
}));

vi.mock("@/domains/auth/server/user-profile", () => ({
  getOrCreateUserProfile: mocks.getOrCreateUserProfile,
  readRoleFromUserMetadata: mocks.readRoleFromUserMetadata,
}));

async function loadRoute() {
  vi.resetModules();
  mocks.cookies.mockResolvedValue({});
  mocks.isSupabaseAuthConfigured.mockReturnValue(true);
  mocks.createClient.mockReturnValue({
    auth: {
      signInWithPassword: mocks.signInWithPassword,
      getUser: mocks.getUser,
    },
  });
  mocks.signInWithPassword.mockResolvedValue({ error: null });
  mocks.getUser.mockResolvedValue({
    data: {
      user: {
        id: "user-1",
        email: "owner@example.com",
        user_metadata: { account_kind: "owner" },
        app_metadata: {},
        created_at: "2026-05-22T12:00:00.000Z",
      },
    },
    error: null,
  });
  mocks.readRoleFromUserMetadata.mockReturnValue("owner");
  mocks.getOrCreateUserProfile.mockResolvedValue({
    userId: "user-1",
    role: "owner",
    subscriptionTier: "free",
    createdAt: "2026-05-22T12:00:00.000Z",
    updatedAt: "2026-05-22T12:00:00.000Z",
  });
  return import("./route");
}

function jsonRequest(body: unknown) {
  return new Request("https://myplace.test/api/auth/sign-in-password", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/auth/sign-in-password", () => {
  beforeEach(() => {
    mocks.cookies.mockReset();
    mocks.createClient.mockReset();
    mocks.isSupabaseAuthConfigured.mockReset();
    mocks.signInWithPassword.mockReset();
    mocks.getUser.mockReset();
    mocks.getOrCreateUserProfile.mockReset();
    mocks.readRoleFromUserMetadata.mockReset();
  });

  test("returns the signed-in public user", async () => {
    const { POST } = await loadRoute();

    const response = await POST(
      jsonRequest({ email: "owner@example.com", password: "password123" }),
    );
    const body = (await response.json()) as {
      user?: {
        id: string;
        email: string;
        role: string;
        subscriptionTier: string;
      };
    };

    expect(response.status).toBe(200);
    expect(body.user).toMatchObject({
      id: "user-1",
      email: "owner@example.com",
      role: "owner",
      subscriptionTier: "free",
    });
  });

  test("returns 400 for invalid JSON", async () => {
    const { POST } = await loadRoute();
    const response = await POST(
      new Request("https://myplace.test/api/auth/sign-in-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 for invalid credentials shape", async () => {
    const { POST } = await loadRoute();
    const response = await POST(jsonRequest({ email: "bad", password: "" }));
    expect(response.status).toBe(400);
  });

  test("returns 503 when auth is not configured", async () => {
    const { POST } = await loadRoute();
    mocks.isSupabaseAuthConfigured.mockReturnValue(false);
    const response = await POST(
      jsonRequest({ email: "owner@example.com", password: "password123" }),
    );
    expect(response.status).toBe(503);
  });

  test("returns 401 when Supabase rejects credentials", async () => {
    const { POST } = await loadRoute();
    mocks.signInWithPassword.mockResolvedValue({
      error: { message: "Invalid login credentials" },
    });
    const response = await POST(
      jsonRequest({ email: "owner@example.com", password: "wrong" }),
    );
    expect(response.status).toBe(401);
  });

  test("returns 500 when signed-in user cannot be loaded", async () => {
    const { POST } = await loadRoute();
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    const response = await POST(
      jsonRequest({ email: "owner@example.com", password: "password123" }),
    );
    expect(response.status).toBe(500);
  });
});
