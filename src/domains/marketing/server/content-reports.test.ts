import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  insert: vi.fn(),
  selectEq: vi.fn(),
  setServiceStatus: vi.fn(),
  setProductStatus: vi.fn(),
  updateProfileStatus: vi.fn(),
  getBusinessById: vi.fn(),
  getProductById: vi.fn(),
  getServiceById: vi.fn(),
  getBusinessBySlug: vi.fn(),
  assertConversationParticipant: vi.fn(),
  isConversationParticipant: vi.fn(),
  revalidateBusinessCatalogItemPage: vi.fn(),
  revalidateBusinessPublicPagesById: vi.fn(),
}));

vi.mock("@/shared/lib/supabase/supabase-server", () => ({
  getSupabaseAdmin: () => ({
    from: () => ({
      insert: (payload: unknown) => ({
        select: () => ({
          single: async () => mocks.insert(payload),
        }),
      }),
      select: () => ({
        eq: () => ({
          eq: async () => mocks.selectEq(),
        }),
      }),
    }),
  }),
}));

vi.mock("@/domains/business/server", () => ({
  getBusinessById: mocks.getBusinessById,
  getBusinessBySlug: mocks.getBusinessBySlug,
  getProductById: mocks.getProductById,
  getServiceById: mocks.getServiceById,
  setProductStatus: mocks.setProductStatus,
  setServiceStatus: mocks.setServiceStatus,
}));

vi.mock("@/domains/auth/server/user-profile", () => ({
  updateProfileStatus: mocks.updateProfileStatus,
}));

vi.mock("@/domains/chat/server", () => ({
  assertConversationParticipant: mocks.assertConversationParticipant,
  isConversationParticipant: mocks.isConversationParticipant,
}));

vi.mock("@/shared/lib/revalidation/public-catalog", () => ({
  revalidateBusinessCatalogItemPage: mocks.revalidateBusinessCatalogItemPage,
}));

vi.mock("@/domains/business/server/revalidate-public", () => ({
  revalidateBusinessPublicPagesById: mocks.revalidateBusinessPublicPagesById,
}));

import {
  ALREADY_REPORTED_ERROR,
  CONTENT_REPORT_AUTO_ACTION_THRESHOLD,
} from "@/domains/marketing/schemas/report";
import {
  applyContentReportThresholdActions,
  countDistinctReporters,
  insertContentReport,
  recordContentReportAndMaybeAct,
} from "@/domains/marketing/server/content-reports";

describe("content reports threshold", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.insert.mockResolvedValue({ data: { id: 1 }, error: null });
    mocks.selectEq.mockResolvedValue({ data: [], error: null });
    mocks.getBusinessById.mockResolvedValue({
      id: 10,
      slug: "demo-salon",
      name: "Demo",
    });
    mocks.setServiceStatus.mockResolvedValue({
      id: 5,
      businessId: 10,
      slug: "haircut",
      status: "pending",
    });
    mocks.setProductStatus.mockResolvedValue({
      id: 7,
      businessId: 10,
      slug: "mug",
      status: "pending",
    });
    mocks.updateProfileStatus.mockResolvedValue({
      userId: "user-bad",
      status: "banned",
    });
  });

  test("insertContentReport throws on unique violation", async () => {
    mocks.insert.mockResolvedValue({
      data: null,
      error: { code: "23505", message: "duplicate" },
    });

    await expect(
      insertContentReport({
        reporterUserId: "r1",
        targetType: "service",
        targetId: "5",
        reason: "spam",
      }),
    ).rejects.toThrow(ALREADY_REPORTED_ERROR);
  });

  test("countDistinctReporters counts unique reporter ids", async () => {
    mocks.selectEq.mockResolvedValue({
      data: [
        { reporter_user_id: "a" },
        { reporter_user_id: "b" },
        { reporter_user_id: "a" },
      ],
      error: null,
    });

    await expect(
      countDistinctReporters({ targetType: "service", targetId: "5" }),
    ).resolves.toBe(2);
  });

  test("does not pending catalog below threshold", async () => {
    mocks.selectEq.mockResolvedValue({
      data: [{ reporter_user_id: "a" }, { reporter_user_id: "b" }],
      error: null,
    });

    await applyContentReportThresholdActions({
      targetType: "service",
      reason: "spam",
      targetId: "5",
      targetLabel: "Haircut",
      url: "https://example.test/s",
    });

    expect(mocks.setServiceStatus).not.toHaveBeenCalled();
  });

  test("sets service pending at threshold", async () => {
    mocks.selectEq.mockResolvedValue({
      data: [
        { reporter_user_id: "a" },
        { reporter_user_id: "b" },
        { reporter_user_id: "c" },
      ],
      error: null,
    });

    await applyContentReportThresholdActions({
      targetType: "service",
      reason: "spam",
      targetId: "5",
      targetLabel: "Haircut",
      url: "https://example.test/s",
    });

    expect(CONTENT_REPORT_AUTO_ACTION_THRESHOLD).toBe(3);
    expect(mocks.setServiceStatus).toHaveBeenCalledWith(5, "pending");
    expect(mocks.revalidateBusinessCatalogItemPage).toHaveBeenCalled();
  });

  test("bans user at threshold", async () => {
    mocks.selectEq.mockResolvedValue({
      data: [
        { reporter_user_id: "a" },
        { reporter_user_id: "b" },
        { reporter_user_id: "c" },
      ],
      error: null,
    });

    await applyContentReportThresholdActions({
      targetType: "user",
      reason: "harassment",
      targetId: "user-bad",
      targetLabel: "user-bad",
      url: "https://example.test/m",
    });

    expect(mocks.updateProfileStatus).toHaveBeenCalledWith(
      "user-bad",
      "banned",
    );
  });

  test("message report also records linked user report", async () => {
    mocks.insert.mockResolvedValue({ data: { id: 11 }, error: null });
    mocks.selectEq.mockResolvedValue({
      data: [{ reporter_user_id: "r1" }],
      error: null,
    });

    await recordContentReportAndMaybeAct({
      reporterUserId: "r1",
      context: {
        targetType: "message",
        reason: "spam",
        targetId: "99",
        targetLabel: "hi",
        linkedUserId: "user-bad",
        url: "https://example.test/m",
      },
    });

    expect(mocks.insert).toHaveBeenCalledTimes(2);
    expect(mocks.insert).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        target_type: "message",
        target_id: "99",
      }),
    );
    expect(mocks.insert).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        target_type: "user",
        target_id: "user-bad",
      }),
    );
  });
});
