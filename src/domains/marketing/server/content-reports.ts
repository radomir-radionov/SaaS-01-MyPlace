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
  getBusinessById,
  getBusinessBySlug,
  getProductById,
  getServiceById,
  setProductStatus,
  setServiceStatus,
} from "@/domains/business/server";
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

export async function resolveContentReportContext(
  body: ContentReportBody,
  userId: string,
  origin: string,
): Promise<ContentReportContext> {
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

  throw new Error("Invalid report target");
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

  if (context.businessSlug) {
    lines.push(`Business slug: ${context.businessSlug}`);
  }
  if (context.itemId != null) {
    lines.push(`Item ID: ${context.itemId}`);
  }
  if (context.reportedUserId) {
    lines.push(`Reported user ID: ${context.reportedUserId}`);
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
}

/**
 * Persist countable report row(s) and apply auto-actions when threshold is met.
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

  await applyContentReportThresholdActions(input.context);
}
