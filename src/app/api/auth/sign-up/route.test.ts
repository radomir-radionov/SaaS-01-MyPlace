import { beforeEach, describe, expect, test, vi } from "vitest";

import { createFormTimingTokenAt, MIN_FORM_SUBMIT_MS } from "@/shared/lib/abuse/form-timing";
import { nextJsonRequest } from "@/test/route-handler-helpers";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  createClient: vi.fn(),
  signUp: vi.fn(),
  upsertUserProfile: vi.fn(),
  readRoleFromUserMetadata: vi.fn(),
  recordPrivacyConsent: vi.fn(),
  resetUserConsumerSavedState: vi.fn(),
  enforceSignUpAbuseGuards: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("@/shared/lib/supabase/auth/server", () => ({
  createClient: mocks.createClient,
}));
vi.mock("@/domains/auth/server/user-profile", () => ({
  upsertUserProfile: mocks.upsertUserProfile,
  readRoleFromUserMetadata: mocks.readRoleFromUserMetadata,
}));
vi.mock("@/domains/auth/server/privacy-consent", () => ({
  PRIVACY_POLICY_VERSION: "2026-07-08",
  recordPrivacyConsent: mocks.recordPrivacyConsent,
}));
vi.mock("@/domains/business/server/consumer-saved", () => ({
  resetUserConsumerSavedState: mocks.resetUserConsumerSavedState,
}));
vi.mock("@/shared/lib/abuse/auth-abuse-guards", () => ({
  enforceSignUpAbuseGuards: mocks.enforceSignUpAbuseGuards,
}));

const validSignUpBody = {
  name: "Alex",
  email: "alex@example.com",
  password: "password123",
  locale: "en",
  accountKind: "client" as const,
  acceptedPrivacyPolicy: true as const,
  acceptedTermsOfService: true as const,
  formToken: createFormTimingTokenAt(Date.now() - MIN_FORM_SUBMIT_MS - 100),
};

async function loadRoute() {
  vi.resetModules();
  mocks.cookies.mockResolvedValue({});
  mocks.enforceSignUpAbuseGuards.mockResolvedValue(null);
  mocks.signUp.mockResolvedValue({
    data: {
      user: {
        id: "user-1",
        email: "alex@example.com",
        user_metadata: { account_kind: "client" },
        app_metadata: {},
        created_at: "2026-07-08T12:00:00.000Z",
      },
      session: null,
    },
    error: null,
  });
  mocks.upsertUserProfile.mockResolvedValue({
    userId: "user-1",
    role: "client",
    subscriptionTier: "free",
    createdAt: "2026-07-08T12:00:00.000Z",
    updatedAt: "2026-07-08T12:00:00.000Z",
  });
  mocks.readRoleFromUserMetadata.mockReturnValue("client");
  mocks.recordPrivacyConsent.mockResolvedValue(undefined);
  mocks.resetUserConsumerSavedState.mockResolvedValue(undefined);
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
      nextJsonRequest("/api/auth/sign-up", "POST", validSignUpBody),
    );
    expect(response.status).toBe(200);
    expect(mocks.signUp).toHaveBeenCalled();
    expect(mocks.recordPrivacyConsent).toHaveBeenCalledWith("user-1", {
      version: "2026-07-08",
      consentedAt: expect.any(String),
    });
    expect(mocks.resetUserConsumerSavedState).toHaveBeenCalledWith("user-1");
  });

  test("rejects sign-up without privacy consent", async () => {
    const { POST } = await loadRoute();
    const { acceptedPrivacyPolicy: _ignored, ...body } = validSignUpBody;
    const response = await POST(
      nextJsonRequest("/api/auth/sign-up", "POST", body),
    );
    expect(response.status).toBe(400);
    expect(mocks.signUp).not.toHaveBeenCalled();
  });

  test("rejects sign-up without terms acceptance", async () => {
    const { POST } = await loadRoute();
    const { acceptedTermsOfService: _ignored, ...body } = validSignUpBody;
    const response = await POST(
      nextJsonRequest("/api/auth/sign-up", "POST", body),
    );
    expect(response.status).toBe(400);
    expect(mocks.signUp).not.toHaveBeenCalled();
  });

  test("rejects invalid email", async () => {
    const { POST } = await loadRoute();
    const response = await POST(
      nextJsonRequest("/api/auth/sign-up", "POST", {
        ...validSignUpBody,
        email: "bad",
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
      nextJsonRequest("/api/auth/sign-up", "POST", validSignUpBody),
    );
    expect(response.status).toBe(400);
  });

  test("returns hasSession when Supabase creates a session", async () => {
    const { POST } = await loadRoute();
    mocks.signUp.mockResolvedValue({
      data: {
        user: {
          id: "user-1",
          email: "owner@example.com",
          user_metadata: { account_kind: "owner" },
          app_metadata: {},
          created_at: "2026-07-08T12:00:00.000Z",
        },
        session: { access_token: "tok" },
      },
      error: null,
    });
    mocks.upsertUserProfile.mockResolvedValue({
      userId: "user-1",
      role: "owner",
      subscriptionTier: "free",
      createdAt: "2026-07-08T12:00:00.000Z",
      updatedAt: "2026-07-08T12:00:00.000Z",
    });
    const response = await POST(
      nextJsonRequest("/api/auth/sign-up", "POST", {
        ...validSignUpBody,
        accountKind: "owner",
      }),
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      hasSession: boolean;
      user?: { id: string; email: string; role: string } | null;
    };
    expect(body.hasSession).toBe(true);
    expect(body.user).toMatchObject({
      id: "user-1",
      email: "owner@example.com",
      role: "owner",
    });
    expect(mocks.upsertUserProfile).toHaveBeenCalledWith("user-1", "owner");
  });

  test("returns 500 when privacy consent recording fails", async () => {
    const { POST } = await loadRoute();
    mocks.recordPrivacyConsent.mockRejectedValue(new Error("db down"));
    const response = await POST(
      nextJsonRequest("/api/auth/sign-up", "POST", validSignUpBody),
    );
    expect(response.status).toBe(500);
  });

  test("returns abuse guard response before sign-up", async () => {
    const { POST } = await loadRoute();
    mocks.enforceSignUpAbuseGuards.mockResolvedValue(
      Response.json({ error: "Too many attempts. Try again later." }, { status: 429 }),
    );
    const response = await POST(
      nextJsonRequest("/api/auth/sign-up", "POST", validSignUpBody),
    );
    expect(response.status).toBe(429);
    expect(mocks.signUp).not.toHaveBeenCalled();
  });
});
