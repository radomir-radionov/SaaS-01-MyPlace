import { beforeEach, describe, expect, test, vi } from "vitest";

import { mockRouteContext } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireSessionUser: vi.fn(),
  requireOwnerRole: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireSessionUser: accessMocks.requireSessionUser,
  requireOwnerRole: accessMocks.requireOwnerRole,
}));
vi.mock("@/domains/business/server/ownership", () => ({
  isSharedDemoPageSlug: (slug: string) =>
    slug === "demo-salon" || slug === "demo-tattoo" || slug === "demo-craftsman",
}));

import { POST } from "./route";

const ctx = mockRouteContext({ slug: "demo-salon" });

describe("POST /api/businesses/slug/:slug/claim", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: true,
      userId: "user-1",
    });
    accessMocks.requireOwnerRole.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "owner",
    });
  });

  test("returns 401 without session", async () => {
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await POST(
      new Request("https://myplace.test/api/businesses/slug/demo-salon/claim", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(401);
  });

  test("rejects non-demo slug", async () => {
    const response = await POST(
      new Request("https://myplace.test/api/businesses/slug/other/claim", {
        method: "POST",
      }),
      mockRouteContext({ slug: "other" }),
    );
    expect(response.status).toBe(400);
  });

  test("rejects claiming the shared demo page", async () => {
    const response = await POST(
      new Request("https://myplace.test/api/businesses/slug/demo-salon/claim", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Demo pages are shared and cannot be claimed",
    });
  });

  test("returns 403 for non-owner role", async () => {
    accessMocks.requireOwnerRole.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "admin",
    });
    const response = await POST(
      new Request("https://myplace.test/api/businesses/slug/demo-salon/claim", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(403);
  });
});
