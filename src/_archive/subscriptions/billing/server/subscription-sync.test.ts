import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getBillingProfileByBepaidCustomerId: vi.fn(),
  getBillingProfileByBepaidSubscriptionId: vi.fn(),
  syncBillingProfile: vi.fn(),
  resolveOwnerProBillingPeriod: vi.fn(),
}));

vi.mock("@/domains/billing/server/profile-billing", () => ({
  getBillingProfileByBepaidCustomerId: mocks.getBillingProfileByBepaidCustomerId,
  getBillingProfileByBepaidSubscriptionId:
    mocks.getBillingProfileByBepaidSubscriptionId,
  syncBillingProfile: mocks.syncBillingProfile,
}));
vi.mock("@/domains/billing/server/bepaid-config", () => ({
  resolveOwnerProBillingPeriod: mocks.resolveOwnerProBillingPeriod,
}));

import { syncBepaidSubscription } from "./subscription-sync";

function subscription(state: string, planId = "pln_pro") {
  return {
    id: "sbs_123",
    state,
    active_to: "2026-07-01T00:00:00Z",
    additional_data: { userId: "user-1" },
    customer: { id: "cst_123" },
    plan: { id: planId },
  };
}

describe("syncBepaidSubscription", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.resolveOwnerProBillingPeriod.mockReturnValue("monthly");
    mocks.syncBillingProfile.mockResolvedValue({});
  });

  test("maps active configured Pro subscriptions to pro", async () => {
    await syncBepaidSubscription(subscription("active"));
    expect(mocks.syncBillingProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        bepaidCustomerId: "cst_123",
        bepaidSubscriptionId: "sbs_123",
        bepaidSubscriptionState: "active",
        bepaidPlanId: "pln_pro",
        bepaidActiveTo: "2026-07-01T00:00:00Z",
        subscriptionTier: "pro",
      }),
    );
  });

  test("maps canceled subscriptions to free", async () => {
    await syncBepaidSubscription(subscription("canceled"));
    expect(mocks.syncBillingProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        subscriptionTier: "free",
        bepaidSubscriptionState: "canceled",
      }),
    );
  });

  test("maps unknown plans to free", async () => {
    mocks.resolveOwnerProBillingPeriod.mockReturnValue(null);
    await syncBepaidSubscription(subscription("active", "pln_other"));
    expect(mocks.syncBillingProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        subscriptionTier: "free",
        bepaidPlanId: "pln_other",
      }),
    );
  });

  test("falls back to profile lookup by subscription id", async () => {
    mocks.getBillingProfileByBepaidSubscriptionId.mockResolvedValue({
      userId: "user-from-profile",
    });
    await syncBepaidSubscription({
      ...subscription("active"),
      additional_data: null,
    });
    expect(mocks.syncBillingProfile).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "user-from-profile" }),
    );
  });
});
