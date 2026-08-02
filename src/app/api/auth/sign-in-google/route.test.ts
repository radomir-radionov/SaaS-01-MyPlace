import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  createClient: vi.fn(),
  signInWithOAuth: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: mocks.cookies,
}));

vi.mock("@/shared/lib/supabase/auth/server", () => ({
  createClient: mocks.createClient,
}));

async function loadRoute() {
  vi.resetModules();
  mocks.cookies.mockResolvedValue({
    set: vi.fn(),
  });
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
          redirectTo: "https://myplace.test/en/auth/callback?next=%2Fen%2Fprofile",
        }),
      }),
    );
  });

  test("returns 400 for invalid JSON", async () => {
    const { POST } = await loadRoute();
    const response = await POST(
      new Request("https://myplace.test/api/auth/sign-in-google", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 for invalid locale", async () => {
    const { POST } = await loadRoute();
    const response = await POST(jsonRequest({ locale: "xx" }));
    expect(response.status).toBe(400);
  });

  test("returns 400 when OAuth start fails", async () => {
    const { POST } = await loadRoute();
    mocks.signInWithOAuth.mockResolvedValue({
      data: { url: null },
      error: { message: "OAuth disabled" },
    });
    const response = await POST(jsonRequest({ locale: "en" }));
    expect(response.status).toBe(400);
  });

  test("returns 500 when OAuth start throws", async () => {
    const { POST } = await loadRoute();
    mocks.signInWithOAuth.mockRejectedValue(new Error("network down"));
    const response = await POST(jsonRequest({ locale: "en" }));
    expect(response.status).toBe(500);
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
          redirectTo: "https://myplace.test/auth/callback",
        }),
      }),
    );
  });

  test("falls back to request URL origin when Origin header is missing", async () => {
    const { POST } = await loadRoute();
    const response = await POST(
      new Request("https://myplace.test/api/auth/sign-in-google", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ locale: "en" }),
      }),
    );
    expect(response.status).toBe(200);
    expect(mocks.signInWithOAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({
          redirectTo: "https://myplace.test/en/auth/callback",
        }),
      }),
    );
  });

  test("stores pending privacy consent when accepted with terms", async () => {
    const cookieStore = { set: vi.fn() };
    const { POST } = await loadRoute();
    mocks.cookies.mockResolvedValue(cookieStore);

    const response = await POST(
      jsonRequest({
        locale: "en",
        acceptedPrivacyPolicy: true,
        acceptedTermsOfService: true,
      }),
    );

    expect(response.status).toBe(200);
    expect(cookieStore.set).toHaveBeenCalled();
  });

  test("rejects privacy acceptance without terms", async () => {
    const { POST } = await loadRoute();
    const response = await POST(
      jsonRequest({
        locale: "en",
        acceptedPrivacyPolicy: true,
        acceptedTermsOfService: false,
      }),
    );
    expect(response.status).toBe(400);
  });
});
