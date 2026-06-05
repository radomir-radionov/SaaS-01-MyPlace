import { beforeEach, describe, expect, test, vi } from "vitest";

import { mockRouteContext } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireSessionUser: vi.fn(),
  requireBusinessAccess: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  getOrCreateUserProfile: vi.fn(),
  activateOwnerPage: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireSessionUser: accessMocks.requireSessionUser,
  requireBusinessAccess: accessMocks.requireBusinessAccess,
}));
vi.mock("@/domains/auth/server/user-profile", () => ({
  getOrCreateUserProfile: domainMocks.getOrCreateUserProfile,
}));
vi.mock("@/domains/business/server/page-active", () => ({
  activateOwnerPage: domainMocks.activateOwnerPage,
}));

import { POST } from "./route";

const ctx = mockRouteContext({ id: "1" });

describe("POST /api/businesses/:id/page-active", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: true,
      userId: "user-1",
    });
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "owner",
    });
    domainMocks.getOrCreateUserProfile.mockResolvedValue({
      userId: "user-1",
      role: "owner",
      subscriptionTier: "free",
      createdAt: "",
      updatedAt: "",
    });
    domainMocks.activateOwnerPage.mockResolvedValue({ ok: true });
  });

  test("returns 401 without session", async () => {
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await POST(
      new Request("https://myplace.test/api/businesses/1/page-active", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(401);
  });

  test("activates page", async () => {
    const response = await POST(
      new Request("https://myplace.test/api/businesses/1/page-active", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.activateOwnerPage).toHaveBeenCalled();
  });

  test("returns 400 for invalid business id", async () => {
    const response = await POST(
      new Request("https://myplace.test/api/businesses/bad/page-active", {
        method: "POST",
      }),
      mockRouteContext({ id: "bad" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 403 for non-owner roles", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "admin",
    });
    const response = await POST(
      new Request("https://myplace.test/api/businesses/1/page-active", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("returns 403 when active page limit is reached", async () => {
    domainMocks.activateOwnerPage.mockResolvedValue({
      ok: false,
      reason: "plan_allows_one",
    });
    const response = await POST(
      new Request("https://myplace.test/api/businesses/1/page-active", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("returns 403 when business access is denied", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Forbidden" }, { status: 403 }),
    });
    const response = await POST(
      new Request("https://myplace.test/api/businesses/1/page-active", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("returns 500 when activation fails unexpectedly", async () => {
    domainMocks.activateOwnerPage.mockRejectedValue(new Error("db down"));
    const response = await POST(
      new Request("https://myplace.test/api/businesses/1/page-active", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(500);
  });

  test("returns 404 when page is missing", async () => {
    domainMocks.activateOwnerPage.mockResolvedValue({
      ok: false,
      reason: "not_found",
    });
    const response = await POST(
      new Request("https://myplace.test/api/businesses/1/page-active", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(404);
  });
});
