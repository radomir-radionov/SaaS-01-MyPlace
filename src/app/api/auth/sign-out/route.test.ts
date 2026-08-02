import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  createClient: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("@/shared/lib/supabase/auth/server", () => ({
  createClient: mocks.createClient,
}));

import { POST } from "./route";

describe("POST /api/auth/sign-out", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.cookies.mockResolvedValue({});
    mocks.signOut.mockResolvedValue({ error: null });
    mocks.createClient.mockReturnValue({ auth: { signOut: mocks.signOut } });
  });

  test("signs out successfully", async () => {
    const response = await POST();
    expect(response.status).toBe(200);
    expect(mocks.signOut).toHaveBeenCalled();
  });

  test("returns 400 when sign-out fails", async () => {
    mocks.signOut.mockResolvedValue({ error: { message: "Session missing" } });
    const response = await POST();
    expect(response.status).toBe(400);
  });

  test("returns 500 when sign-out throws", async () => {
    mocks.signOut.mockRejectedValue(new Error("auth unavailable"));
    const response = await POST();
    expect(response.status).toBe(500);
  });
});
