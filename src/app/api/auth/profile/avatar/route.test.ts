import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  createClient: vi.fn(),
  getSessionUser: vi.fn(),
  assertProfileNotBanned: vi.fn(),
  updateAuthUserProfileMetadata: vi.fn(),
  toPublicUser: vi.fn(),
  upload: vi.fn(),
  getPublicUrl: vi.fn(),
}));

const nsfwMocks = vi.hoisted(() => ({
  classifyImageBuffer: vi.fn(),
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
vi.mock("@/domains/auth/server/profile-metadata", () => ({
  updateAuthUserProfileMetadata: mocks.updateAuthUserProfileMetadata,
  AVATAR_STORAGE_BUCKET: "avatars",
  USER_METADATA_AVATAR_URL: "avatar_url",
}));
vi.mock("@/domains/auth/server/public-user", () => ({
  toPublicUser: mocks.toPublicUser,
}));
vi.mock("@/shared/lib/moderation/nsfw-image", () => ({
  classifyImageBuffer: nsfwMocks.classifyImageBuffer,
}));
vi.mock("@/shared/lib/abuse/content-abuse-guards", () => ({
  enforceImageUploadRateLimits: vi.fn().mockResolvedValue(null),
}));

import { POST } from "./route";

const authUser = {
  id: "user-1",
  email: "user@example.com",
  user_metadata: {},
  app_metadata: {},
};

/** Minimal valid PNG signature so magic-byte checks pass. */
const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
]);

function pngFile(name = "avatar.png") {
  return new File([PNG_BYTES], name, { type: "image/png" });
}

function avatarRequest(file?: File) {
  const form = new FormData();
  if (file) form.set("file", file);
  return new Request("https://myplace.test/api/auth/profile/avatar", {
    method: "POST",
    body: form,
  });
}

describe("POST /api/auth/profile/avatar", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.cookies.mockResolvedValue({});
    mocks.getSessionUser.mockResolvedValue(authUser);
    mocks.assertProfileNotBanned.mockResolvedValue({ ok: true });
    mocks.upload.mockResolvedValue({ error: null });
    mocks.getPublicUrl.mockReturnValue({
      data: { publicUrl: "https://cdn.test/avatar.jpg" },
    });
    mocks.updateAuthUserProfileMetadata.mockResolvedValue({ user: authUser });
    mocks.toPublicUser.mockReturnValue({ id: "user-1" });
    nsfwMocks.classifyImageBuffer.mockResolvedValue({
      flagged: false,
      categories: [],
    });
    mocks.createClient.mockReturnValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: authUser } }) },
      storage: {
        from: vi.fn().mockReturnValue({
          upload: mocks.upload,
          getPublicUrl: mocks.getPublicUrl,
        }),
      },
    });
  });

  test("returns 401 without session", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    const response = await POST(avatarRequest());
    expect(response.status).toBe(401);
  });

  test("returns 400 for invalid multipart body", async () => {
    const response = await POST(
      new Request("https://myplace.test/api/auth/profile/avatar", {
        method: "POST",
        headers: { "content-type": "multipart/form-data; boundary=bad" },
        body: "not-multipart",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("rejects missing file", async () => {
    const response = await POST(avatarRequest());
    expect(response.status).toBe(400);
  });

  test("uploads valid image", async () => {
    const response = await POST(avatarRequest(pngFile()));
    expect(response.status).toBe(200);
    expect(mocks.upload).toHaveBeenCalled();
    expect(nsfwMocks.classifyImageBuffer).toHaveBeenCalled();
  });

  test("rejects unsupported mime type", async () => {
    const file = new File([new Uint8Array([1])], "avatar.gif", {
      type: "image/gif",
    });
    const response = await POST(avatarRequest(file));
    expect(response.status).toBe(400);
  });

  test("rejects oversized image", async () => {
    const file = new File([new Uint8Array(3 * 1024 * 1024)], "avatar.png", {
      type: "image/png",
    });
    const response = await POST(avatarRequest(file));
    expect(response.status).toBe(400);
  });

  test("returns 401 when Supabase user is missing", async () => {
    mocks.createClient.mockReturnValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
      storage: { from: vi.fn() },
    });
    const response = await POST(avatarRequest(pngFile()));
    expect(response.status).toBe(401);
  });

  test("returns 400 when storage upload fails", async () => {
    mocks.upload.mockResolvedValue({ error: { message: "quota" } });
    const response = await POST(avatarRequest(pngFile()));
    expect(response.status).toBe(400);
  });

  test("returns 400 when metadata update fails", async () => {
    mocks.updateAuthUserProfileMetadata.mockResolvedValue({
      error: "Could not save avatar",
    });
    const response = await POST(avatarRequest(pngFile()));
    expect(response.status).toBe(400);
  });

  test("returns 403 when profile is banned", async () => {
    mocks.assertProfileNotBanned.mockResolvedValue({
      ok: false,
      response: Response.json(
        { error: "banned", code: "PROFILE_BANNED" },
        { status: 403 },
      ),
    });
    const response = await POST(avatarRequest(pngFile()));
    expect(response.status).toBe(403);
  });

  test("returns 429 when upload rate limited", async () => {
    const { enforceImageUploadRateLimits } = await import(
      "@/shared/lib/abuse/content-abuse-guards"
    );
    vi.mocked(enforceImageUploadRateLimits).mockResolvedValueOnce(
      Response.json({ error: "Too many requests" }, { status: 429 }),
    );
    const response = await POST(avatarRequest(pngFile()));
    expect(response.status).toBe(429);
  });

  test("blocks flagged images before upload", async () => {
    nsfwMocks.classifyImageBuffer.mockResolvedValue({
      flagged: true,
      categories: ["nsfw/porn"],
    });
    const response = await POST(avatarRequest(pngFile()));
    expect(response.status).toBe(400);
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  test("returns 503 when image moderation is unavailable", async () => {
    nsfwMocks.classifyImageBuffer.mockRejectedValue(new Error("model down"));
    const response = await POST(avatarRequest(pngFile()));
    expect(response.status).toBe(503);
    expect(mocks.upload).not.toHaveBeenCalled();
  });
});
