import type {
  ContentReportBody,
  ContentReportContext,
  ContentReportTargetType,
} from "@/domains/marketing/schemas/report";
import {
  ALREADY_REPORTED_ERROR,
  CANNOT_REPORT_SELF_ERROR,
  CONTENT_REPORT_AUTO_ACTION_THRESHOLD,
  PRODUCT_NOT_FOUND_ERROR,
  SERVICE_NOT_FOUND_ERROR,
  USER_NOT_FOUND_ERROR,
} from "@/domains/marketing/schemas/report";
import {
  assertConversationParticipant,
  isConversationParticipant,
} from "@/domains/chat/server";
import {
  getBusinessById,
  getBusinessBySlug,
  getProductById,
  getServiceById,
  setProductStatus,
  setServiceStatus,
} from "@/domains/business/server";
import { updateProfileStatus } from "@/domains/auth/server/user-profile";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";
import { revalidateBusinessCatalogItemPage } from "@/shared/lib/revalidation/public-catalog";
import { revalidateBusinessPublicPagesById } from "@/domains/business/server/revalidate-public";

export const CONTENT_REPORTS_UNAVAILABLE_ERROR =
  "content_reports table is not available";

type ContentReportRow = {
  id: number;
  reporter_user_id: string;
  target_type: ContentReportTargetType;
  target_id: string;
};

function peerUserIdFromConversation(
  clientUserId: string,
  ownerUserId: string,
  viewerUserId: string,
): string | null {
  if (viewerUserId === ownerUserId) return clientUserId;
  if (viewerUserId === clientUserId) return ownerUserId;
  return null;
}

export async function resolveContentReportContext(
  body: ContentReportBody,
  userId: string,
  origin: string,
): Promise<ContentReportContext> {
  if (body.targetType === "message") {
    await assertConversationParticipant(body.conversationId, userId);
    const sb = getSupabaseAdmin();
    if (!sb) {
      throw new Error("support_messages table is not available");
    }

    const { data, error } = await sb
      .from("conversation_messages")
      .select("id, conversation_id, body, image_url, sender_user_id")
      .eq("id", body.messageId)
      .eq("conversation_id", body.conversationId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) throw new Error("Message not found");

    const senderUserId =
      typeof data.sender_user_id === "string" ? data.sender_user_id : null;
    if (senderUserId && senderUserId === userId) {
      throw new Error(CANNOT_REPORT_SELF_ERROR);
    }

    const preview =
      typeof data.body === "string" && data.body.trim().length > 0
        ? data.body.trim().slice(0, 200)
        : data.image_url
          ? "[image message]"
          : "[empty message]";

    return {
      targetType: "message",
      reason: body.reason,
      targetId: String(body.messageId),
      targetLabel: preview,
      conversationId: body.conversationId,
      messageId: body.messageId,
      ...(senderUserId ? { linkedUserId: senderUserId } : {}),
      url: new URL(
        `/messages?conversation=${body.conversationId}`,
        origin,
      ).toString(),
      ...(body.details ? { details: body.details } : {}),
    };
  }

  if (body.targetType === "business_profile") {
    const business = await getBusinessBySlug(body.businessSlug);
    if (!business) {
      throw new Error("Business not found");
    }

    return {
      targetType: "business_profile",
      reason: body.reason,
      targetId: String(business.id),
      targetLabel: business.name,
      businessSlug: body.businessSlug,
      url: new URL(`/business/${body.businessSlug}`, origin).toString(),
      ...(body.details ? { details: body.details } : {}),
    };
  }

  if (body.targetType === "product") {
    const product = await getProductById(body.itemId);
    if (!product) throw new Error(PRODUCT_NOT_FOUND_ERROR);
    const business = await getBusinessById(product.businessId);
    if (!business) throw new Error("Business not found");

    return {
      targetType: "product",
      reason: body.reason,
      targetId: String(product.id),
      targetLabel: product.name,
      itemId: product.id,
      businessSlug: business.slug,
      url: new URL(
        `/business/${business.slug}/products/${product.slug}`,
        origin,
      ).toString(),
      ...(body.details ? { details: body.details } : {}),
    };
  }

  if (body.targetType === "service") {
    const service = await getServiceById(body.itemId);
    if (!service) throw new Error(SERVICE_NOT_FOUND_ERROR);
    const business = await getBusinessById(service.businessId);
    if (!business) throw new Error("Business not found");

    return {
      targetType: "service",
      reason: body.reason,
      targetId: String(service.id),
      targetLabel: service.name,
      itemId: service.id,
      businessSlug: business.slug,
      url: new URL(
        `/business/${business.slug}/services/${service.slug}`,
        origin,
      ).toString(),
      ...(body.details ? { details: body.details } : {}),
    };
  }

  // user
  if (body.userId === userId) {
    throw new Error(CANNOT_REPORT_SELF_ERROR);
  }

  const conversation = await assertConversationParticipant(
    body.conversationId,
    userId,
  );
  if (!isConversationParticipant(conversation, body.userId)) {
    throw new Error("Forbidden");
  }
  const peerId = peerUserIdFromConversation(
    conversation.client_user_id,
    conversation.owner_user_id,
    userId,
  );
  if (peerId !== body.userId) {
    throw new Error("Forbidden");
  }

  return {
    targetType: "user",
    reason: body.reason,
    targetId: body.userId,
    targetLabel: body.userId,
    conversationId: body.conversationId,
    reportedUserId: body.userId,
    url: new URL(
      `/messages?conversation=${body.conversationId}`,
      origin,
    ).toString(),
    ...(body.details ? { details: body.details } : {}),
  };
}

export function formatContentReportMessage(
  context: ContentReportContext,
  reporterEmail: string,
): string {
  const lines = [
    "[Content report]",
    `Reason: ${context.reason}`,
    `Target type: ${context.targetType}`,
    `Target: ${context.targetLabel}`,
    `Target ID: ${context.targetId}`,
    `URL: ${context.url}`,
    `Reporter: ${reporterEmail}`,
  ];

  if (context.conversationId) {
    lines.push(`Conversation ID: ${context.conversationId}`);
  }
  if (context.messageId != null) {
    lines.push(`Message ID: ${context.messageId}`);
  }
  if (context.businessSlug) {
    lines.push(`Business slug: ${context.businessSlug}`);
  }
  if (context.itemId != null) {
    lines.push(`Item ID: ${context.itemId}`);
  }
  if (context.reportedUserId) {
    lines.push(`Reported user ID: ${context.reportedUserId}`);
  }
  if (context.linkedUserId) {
    lines.push(`Linked user ID (message author): ${context.linkedUserId}`);
  }
  if (context.details) {
    lines.push("", "Reporter details:", context.details);
  }

  return lines.join("\n");
}

function isUniqueViolation(error: { code?: string; message?: string }): boolean {
  return (
    error.code === "23505" ||
    (error.message?.toLowerCase().includes("duplicate") ?? false)
  );
}

export async function insertContentReport(input: {
  readonly reporterUserId: string;
  readonly targetType: ContentReportTargetType;
  readonly targetId: string;
  readonly reason: string;
  readonly details?: string;
}): Promise<{ id: number; alreadyExisted: boolean }> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    throw new Error(CONTENT_REPORTS_UNAVAILABLE_ERROR);
  }

  const { data, error } = await sb
    .from("content_reports")
    .insert({
      reporter_user_id: input.reporterUserId,
      target_type: input.targetType,
      target_id: input.targetId,
      reason: input.reason,
      details: input.details ?? null,
    })
    .select("id")
    .single();

  if (error) {
    if (isUniqueViolation(error)) {
      throw new Error(ALREADY_REPORTED_ERROR);
    }
    throw new Error(error.message || "Failed to save content report");
  }

  return { id: data.id as number, alreadyExisted: false };
}

export async function countDistinctReporters(input: {
  readonly targetType: ContentReportTargetType;
  readonly targetId: string;
}): Promise<number> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    throw new Error(CONTENT_REPORTS_UNAVAILABLE_ERROR);
  }

  const { data, error } = await sb
    .from("content_reports")
    .select("reporter_user_id")
    .eq("target_type", input.targetType)
    .eq("target_id", input.targetId);

  if (error) throw new Error(error.message);

  const unique = new Set(
    (data as Pick<ContentReportRow, "reporter_user_id">[] | null)?.map(
      (row) => row.reporter_user_id,
    ) ?? [],
  );
  return unique.size;
}

export async function applyContentReportThresholdActions(
  context: ContentReportContext,
): Promise<void> {
  if (
    context.targetType === "product" ||
    context.targetType === "service"
  ) {
    const count = await countDistinctReporters({
      targetType: context.targetType,
      targetId: context.targetId,
    });
    if (count < CONTENT_REPORT_AUTO_ACTION_THRESHOLD) return;

    const itemId = Number(context.targetId);
    if (!Number.isFinite(itemId)) return;

    if (context.targetType === "service") {
      const service = await setServiceStatus(itemId, "pending");
      const business = await getBusinessById(service.businessId);
      if (business) {
        revalidateBusinessCatalogItemPage(
          business.slug,
          service.slug,
          "service",
        );
        await revalidateBusinessPublicPagesById(business.id, {
          includeHome: true,
        });
      }
      return;
    }

    const product = await setProductStatus(itemId, "pending");
    const business = await getBusinessById(product.businessId);
    if (business) {
      revalidateBusinessCatalogItemPage(
        business.slug,
        product.slug,
        "product",
      );
      await revalidateBusinessPublicPagesById(business.id, {
        includeHome: true,
      });
    }
    return;
  }

  const userTargetId =
    context.targetType === "user"
      ? context.targetId
      : context.linkedUserId ?? null;
  if (!userTargetId) return;

  const count = await countDistinctReporters({
    targetType: "user",
    targetId: userTargetId,
  });
  if (count < CONTENT_REPORT_AUTO_ACTION_THRESHOLD) return;

  await updateProfileStatus(userTargetId, "banned");
}

/**
 * Persist countable report row(s) and apply auto-actions when threshold is met.
 * Message reports also count toward the message author (user target).
 */
export async function recordContentReportAndMaybeAct(input: {
  readonly reporterUserId: string;
  readonly context: ContentReportContext;
}): Promise<void> {
  await insertContentReport({
    reporterUserId: input.reporterUserId,
    targetType: input.context.targetType,
    targetId: input.context.targetId,
    reason: input.context.reason,
    details: input.context.details,
  });

  if (
    input.context.targetType === "message" &&
    input.context.linkedUserId
  ) {
    try {
      await insertContentReport({
        reporterUserId: input.reporterUserId,
        targetType: "user",
        targetId: input.context.linkedUserId,
        reason: input.context.reason,
        details: input.context.details,
      });
    } catch (error) {
      if (!(error instanceof Error) || error.message !== ALREADY_REPORTED_ERROR) {
        throw error;
      }
    }
  }

  await applyContentReportThresholdActions(input.context);
}
