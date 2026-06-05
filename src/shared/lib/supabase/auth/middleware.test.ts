import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createServerClient: vi.fn(),
  getUser: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: mocks.createServerClient,
}));

type CookieToSet = {
  name: string;
  value: string;
  options?: Record<string, unknown>;
};

type ServerClientOptions = {
  cookies: {
    setAll: (cookies: CookieToSet[]) => void;
  };
};

async function loadUpdateSession() {
  vi.resetModules();
  process.env.SUPABASE_URL = "https://supabase.example";
  process.env.SUPABASE_PUBLISHABLE_KEY = "publishable-key";
  mocks.createServerClient.mockImplementation(
    (_url: string, _key: string, options: ServerClientOptions) => ({
      auth: {
        getUser: async () => {
          options.cookies.setAll([
            {
              name: "sb-auth-token",
              value: "fresh-token",
              options: { httpOnly: true, path: "/" },
            },
          ]);
          return mocks.getUser();
        },
      },
    }),
  );
  return import("./middleware");
}

function authRequest(path: string) {
  return new NextRequest(new URL(path, "https://myplace.test"), {
    headers: {
      cookie: "sb-auth-token=stale-token",
    },
  });
}

describe("updateSession auth-surface redirects", () => {
  beforeEach(() => {
    mocks.createServerClient.mockReset();
    mocks.getUser.mockReset();
  });

  test("redirects signed-in auth-surface visitors to a safe next destination", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    const { updateSession } = await loadUpdateSession();

    const response = await updateSession(
      authRequest("/sign-in?next=/profile"),
      NextResponse.next(),
    );

    expect(response.headers.get("location")).toBe("https://myplace.test/profile");
    expect(response.headers.get("set-cookie")).toContain("sb-auth-token=fresh-token");
  });

  test("falls back to locale home for unsafe next destinations", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    const { updateSession } = await loadUpdateSession();

    const response = await updateSession(
      authRequest("/ru/sign-in?next=https://evil.test"),
      NextResponse.next(),
    );

    expect(response.headers.get("location")).toBe("https://myplace.test/ru");
  });

  test("skips Supabase getUser when no auth cookies are present", async () => {
    const { updateSession } = await loadUpdateSession();

    await updateSession(
      new NextRequest(new URL("/sign-in", "https://myplace.test")),
      NextResponse.next(),
    );

    expect(mocks.createServerClient).not.toHaveBeenCalled();
  });
});

describe("updateSession protected routes", () => {
  beforeEach(() => {
    mocks.createServerClient.mockReset();
    mocks.getUser.mockReset();
  });

  test("redirects guests on protected paths to sign-in with next", async () => {
    const { updateSession } = await loadUpdateSession();

    const response = await updateSession(
      new NextRequest(new URL("/following", "https://myplace.test")),
      NextResponse.next(),
    );

    expect(response.headers.get("location")).toBe(
      "https://myplace.test/sign-in?next=%2Ffollowing",
    );
    expect(mocks.createServerClient).not.toHaveBeenCalled();
  });

  test("redirects unauthenticated visitors with stale auth cookies", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null } });
    const { updateSession } = await loadUpdateSession();

    const response = await updateSession(
      authRequest("/profile"),
      NextResponse.next(),
    );

    expect(response.headers.get("location")).toBe(
      "https://myplace.test/sign-in?next=%2Fprofile",
    );
  });

  test("allows help routes without auth cookies", async () => {
    const { updateSession } = await loadUpdateSession();

    for (const path of ["/help/faq", "/help/contact"]) {
      const response = await updateSession(
        new NextRequest(new URL(path, "https://myplace.test")),
        NextResponse.next(),
      );

      expect(response.status).toBe(200);
      expect(response.headers.get("location")).toBeNull();
    }

    expect(mocks.createServerClient).not.toHaveBeenCalled();
  });

  test("allows public shell routes without auth cookies", async () => {
    const { updateSession } = await loadUpdateSession();

    const response = await updateSession(
      new NextRequest(new URL("/about", "https://myplace.test")),
      NextResponse.next(),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(mocks.createServerClient).not.toHaveBeenCalled();
  });
});
