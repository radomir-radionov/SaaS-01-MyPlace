import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  createClient: vi.fn(),
  signInWithOAuth: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: mocks.cookies,
}));

vi.mock("@/utils/supabase/server", () => ({
  createClient: mocks.createClient,
}));

async function loadRoute() {
  vi.resetModules();
  mocks.cookies.mockResolvedValue({});
  mocks.createClient.mockReturnValue({
    auth: {
      signInWithOAuth: mocks.signInWithOAuth,
    },
  });
  mocks.signInWithOAuth.mockResolvedValue({
    data: { url: "https://accounts.google.test/oauth" },
    error: null,
  });
  return import("./route");
}

function jsonRequest(body: unknown) {
  return new Request("https://myplace.test/api/auth/sign-in-google", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://myplace.test",
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/auth/sign-in-google", () => {
  beforeEach(() => {
    mocks.cookies.mockReset();
    mocks.createClient.mockReset();
    mocks.signInWithOAuth.mockReset();
  });

  test("includes a safe next destination in the OAuth callback URL", async () => {
    const { POST } = await loadRoute();

    const response = await POST(jsonRequest({ locale: "en", next: "/profile" }));

    expect(response.status).toBe(200);
    expect(mocks.signInWithOAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({
          redirectTo: "https://myplace.test/auth/callback?next=%2Fprofile",
        }),
      }),
    );
  });

  test("omits unsafe next destinations from the OAuth callback URL", async () => {
    const { POST } = await loadRoute();

    const response = await POST(
      jsonRequest({ locale: "ru", next: "https://evil.test" }),
    );

    expect(response.status).toBe(200);
    expect(mocks.signInWithOAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({
          redirectTo: "https://myplace.test/ru/auth/callback",
        }),
      }),
    );
  });
});
