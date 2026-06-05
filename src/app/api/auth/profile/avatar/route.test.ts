import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  createClient: vi.fn(),
  getSessionUser: vi.fn(),
  updateAuthUserProfileMetadata: vi.fn(),
  toPublicUser: vi.fn(),
  upload: vi.fn(),
  getPublicUrl: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("@/shared/lib/supabase/auth/server", () => ({
  createClient: mocks.createClient,
}));
vi.mock("@/domains/auth/server/get-session-user", () => ({
  getSessionUser: mocks.getSessionUser,
}));
vi.mock("@/domains/auth/server/profile-metadata", () => ({
  updateAuthUserProfileMetadata: mocks.updateAuthUserProfileMetadata,
  AVATAR_STORAGE_BUCKET: "avatars",
  USER_METADATA_AVATAR_URL: "avatar_url",
}));
vi.mock("@/domains/auth/server/public-user", () => ({
  toPublicUser: mocks.toPublicUser,
}));

import { POST } from "./route";

const authUser = {
  id: "user-1",
  email: "user@example.com",
  user_metadata: {},
  app_metadata: {},
};

function avatarRequest(file?: File) {
  const form = new FormData();
  if (file) form.set("file", file);
  return new Request("https://myplace.test/api/auth/profile/avatar", {
    method: "POST",
    body: form,
  });
}

describe("POST /api/auth/profile/avatar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.cookies.mockResolvedValue({});
    mocks.getSessionUser.mockResolvedValue(authUser);
    mocks.upload.mockResolvedValue({ error: null });
    mocks.getPublicUrl.mockReturnValue({
      data: { publicUrl: "https://cdn.test/avatar.jpg" },
    });
    mocks.updateAuthUserProfileMetadata.mockResolvedValue({ user: authUser });
    mocks.toPublicUser.mockReturnValue({ id: "user-1" });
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
    const file = new File([new Uint8Array([1, 2, 3])], "avatar.png", {
      type: "image/png",
    });
    const response = await POST(avatarRequest(file));
    expect(response.status).toBe(200);
    expect(mocks.upload).toHaveBeenCalled();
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
    const file = new File([new Uint8Array([1])], "avatar.png", {
      type: "image/png",
    });
    const response = await POST(avatarRequest(file));
    expect(response.status).toBe(401);
  });

  test("returns 400 when storage upload fails", async () => {
    mocks.upload.mockResolvedValue({ error: { message: "Bucket missing" } });
    const file = new File([new Uint8Array([1])], "avatar.png", {
      type: "image/png",
    });
    const response = await POST(avatarRequest(file));
    expect(response.status).toBe(400);
  });

  test("returns 400 when metadata update fails", async () => {
    mocks.updateAuthUserProfileMetadata.mockResolvedValue({
      error: "Could not update profile",
    });
    const file = new File([new Uint8Array([1])], "avatar.png", {
      type: "image/png",
    });
    const response = await POST(avatarRequest(file));
    expect(response.status).toBe(400);
  });
});
