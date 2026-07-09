import { beforeEach, describe, expect, test, vi } from "vitest";

import { mockRouteContext } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireSessionUser: vi.fn(),
  requireOwnerRole: vi.fn(),
}));

const limitMocks = vi.hoisted(() => ({
  requireOwnerWithinPageLimit: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  claimDemoBusinessIfUnowned: vi.fn(),
  listBusinessesOwnedByUser: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireSessionUser: accessMocks.requireSessionUser,
  requireOwnerRole: accessMocks.requireOwnerRole,
}));
vi.mock("@/app/api/_lib/owner-page-limit", () => ({
  requireOwnerWithinPageLimit: limitMocks.requireOwnerWithinPageLimit,
}));
vi.mock("@/domains/business/server/ownership", () => ({
  claimDemoBusinessIfUnowned: domainMocks.claimDemoBusinessIfUnowned,
  listBusinessesOwnedByUser: domainMocks.listBusinessesOwnedByUser,
  CLAIMABLE_DEMO_SLUG: "demo-cafe",
}));

import { POST } from "./route";

const ctx = mockRouteContext({ slug: "demo-cafe" });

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
    domainMocks.claimDemoBusinessIfUnowned.mockResolvedValue({
      ok: true,
      businessId: 1,
      alreadyOwned: false,
    });
    domainMocks.listBusinessesOwnedByUser.mockResolvedValue([]);
    limitMocks.requireOwnerWithinPageLimit.mockResolvedValue({ ok: true });
  });

  test("returns 401 without session", async () => {
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await POST(
      new Request("https://myplace.test/api/businesses/slug/demo-cafe/claim", {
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

  test("claims demo business", async () => {
    const response = await POST(
      new Request("https://myplace.test/api/businesses/slug/demo-cafe/claim", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.claimDemoBusinessIfUnowned).toHaveBeenCalled();
  });

  test("returns 403 for non-owner role", async () => {
    accessMocks.requireOwnerRole.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "admin",
    });
    const response = await POST(
      new Request("https://myplace.test/api/businesses/slug/demo-cafe/claim", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("returns 404 when demo page is missing", async () => {
    domainMocks.claimDemoBusinessIfUnowned.mockResolvedValue({
      ok: false,
      reason: "not_found",
    });
    const response = await POST(
      new Request("https://myplace.test/api/businesses/slug/demo-cafe/claim", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 409 when demo is already owned", async () => {
    domainMocks.claimDemoBusinessIfUnowned.mockResolvedValue({
      ok: false,
      reason: "already_owned",
    });
    const response = await POST(
      new Request("https://myplace.test/api/businesses/slug/demo-cafe/claim", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(409);
  });

  test("returns 500 when claim fails unexpectedly", async () => {
    domainMocks.claimDemoBusinessIfUnowned.mockRejectedValue(new Error("db down"));
    const response = await POST(
      new Request("https://myplace.test/api/businesses/slug/demo-cafe/claim", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(500);
  });

  test("returns 403 when page limit reached for a new claim", async () => {
    limitMocks.requireOwnerWithinPageLimit.mockResolvedValue({
      ok: false,
      response: Response.json(
        { error: "Business page limit reached" },
        { status: 403 },
      ),
    });
    const response = await POST(
      new Request("https://myplace.test/api/businesses/slug/demo-cafe/claim", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(403);
    expect(domainMocks.claimDemoBusinessIfUnowned).not.toHaveBeenCalled();
  });

  test("skips page limit when owner already owns the demo page", async () => {
    domainMocks.listBusinessesOwnedByUser.mockResolvedValue([
      { id: 1, slug: "demo-cafe" },
    ]);
    domainMocks.claimDemoBusinessIfUnowned.mockResolvedValue({
      ok: true,
      businessId: 1,
      alreadyOwned: true,
    });
    const response = await POST(
      new Request("https://myplace.test/api/businesses/slug/demo-cafe/claim", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(limitMocks.requireOwnerWithinPageLimit).not.toHaveBeenCalled();
  });
});
