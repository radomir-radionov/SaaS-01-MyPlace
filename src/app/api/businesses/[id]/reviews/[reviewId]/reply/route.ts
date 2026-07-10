import { NextRequest } from "next/server";
import { z } from "zod";

import { requireBusinessAccess } from "@/app/api/_lib/business-access-auth";
import { replyToReviewBodySchema } from "@/domains/business/schemas";
import {
  getBusinessById,
  replyToReviewAsOwner,
  REVIEW_FORBIDDEN_ERROR,
  REVIEW_NOT_FOUND_ERROR,
} from "@/domains/business/server";
import { revalidateBusinessPublicPages } from "@/shared/lib/revalidation/public-catalog";
import {
  assertTextAllowed,
  contentModerationErrorResponse,
} from "@/shared/lib/moderation";

type RouteContext = { params: Promise<{ id: string; reviewId: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id, reviewId: reviewIdRaw } = await context.params;
    const businessId = parseInt(id, 10);
    const reviewId = parseInt(reviewIdRaw, 10);
    if (Number.isNaN(businessId) || Number.isNaN(reviewId)) {
      return Response.json({ error: "Invalid review id" }, { status: 400 });
    }

    const authz = await requireBusinessAccess(businessId, "update_business");
    if (!authz.ok) return authz.response;

    const business = await getBusinessById(businessId);
    if (!business) {
      return Response.json({ error: "Business not found" }, { status: 404 });
    }

    const body = replyToReviewBodySchema.parse(await request.json());
    await assertTextAllowed({
      surface: "review",
      fields: [{ name: "owner reply", text: body.reply }],
    });

    const review = await replyToReviewAsOwner(
      businessId,
      reviewId,
      authz.userId,
      body.reply,
    );
    revalidateBusinessPublicPages(business.slug);
    return Response.json(review);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid reply data", details: error.issues },
        { status: 400 },
      );
    }
    if (error instanceof Error && error.message === REVIEW_NOT_FOUND_ERROR) {
      return Response.json({ error: "Review not found" }, { status: 404 });
    }
    if (error instanceof Error && error.message === REVIEW_FORBIDDEN_ERROR) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
    const moderationResponse = contentModerationErrorResponse(error);
    if (moderationResponse) return moderationResponse;
    return Response.json({ error: "Failed to reply to review" }, { status: 500 });
  }
}
