import { NextRequest } from "next/server";
import { updateReviewBodySchema } from "@/domains/business/schemas";
import { requireShopperRole } from "@/app/api/_lib/business-access-auth";
import {
  assertReviewImageUrlsAllowed,
  INVALID_REVIEW_IMAGE_URL_ERROR,
} from "@/domains/business/review-image-constants";
import {
  deleteReviewForBusiness,
  getBusinessById,
  REVIEW_EDIT_EXPIRED_ERROR,
  REVIEW_FORBIDDEN_ERROR,
  REVIEW_NOT_FOUND_ERROR,
  updateReviewForBusiness,
} from "@/domains/business/server";
import { revalidateBusinessPublicPages } from "@/shared/lib/revalidation/public-catalog";
import {
  assertTextAllowed,
  contentModerationErrorResponse,
} from "@/shared/lib/moderation";
import { z } from "zod";

type RouteContext = { params: Promise<{ id: string; reviewId: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const shopperCheck = await requireShopperRole();
    if (!shopperCheck.ok) return shopperCheck.response;

    const { id, reviewId: reviewIdRaw } = await context.params;
    const businessId = parseInt(id, 10);
    const reviewId = parseInt(reviewIdRaw, 10);
    if (Number.isNaN(businessId) || Number.isNaN(reviewId)) {
      return Response.json({ error: "Invalid review id" }, { status: 400 });
    }

    const business = await getBusinessById(businessId);
    if (!business) {
      return Response.json({ error: "Business not found" }, { status: 404 });
    }

    const body = await request.json();
    const data = updateReviewBodySchema.parse(body);
    assertReviewImageUrlsAllowed(data.imageUrls, businessId);
    await assertTextAllowed({
      surface: "review",
      fields: [{ name: "review comment", text: data.comment }],
    });
    const review = await updateReviewForBusiness(
      businessId,
      reviewId,
      data,
      shopperCheck.userId,
    );
    revalidateBusinessPublicPages(business.slug);
    return Response.json(review);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid review data", details: error.issues },
        { status: 400 },
      );
    }
    if (
      error instanceof Error &&
      error.message === INVALID_REVIEW_IMAGE_URL_ERROR
    ) {
      return Response.json(
        {
          error:
            "Review images must be uploaded through MyPlace (invalid image URL).",
        },
        { status: 400 },
      );
    }
    if (error instanceof Error && error.message === REVIEW_NOT_FOUND_ERROR) {
      return Response.json({ error: "Review not found" }, { status: 404 });
    }
    if (error instanceof Error && error.message === REVIEW_FORBIDDEN_ERROR) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
    if (error instanceof Error && error.message === REVIEW_EDIT_EXPIRED_ERROR) {
      return Response.json(
        { error: "The edit window for this review has expired." },
        { status: 403 },
      );
    }
    const moderationResponse = contentModerationErrorResponse(error);
    if (moderationResponse) return moderationResponse;
    return Response.json({ error: "Failed to update review" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const shopperCheck = await requireShopperRole();
    if (!shopperCheck.ok) return shopperCheck.response;

    const { id, reviewId: reviewIdRaw } = await context.params;
    const businessId = parseInt(id, 10);
    const reviewId = parseInt(reviewIdRaw, 10);
    if (Number.isNaN(businessId) || Number.isNaN(reviewId)) {
      return Response.json({ error: "Invalid review id" }, { status: 400 });
    }

    const business = await getBusinessById(businessId);
    if (!business) {
      return Response.json({ error: "Business not found" }, { status: 404 });
    }

    await deleteReviewForBusiness(businessId, reviewId, shopperCheck.userId);
    revalidateBusinessPublicPages(business.slug);
    return Response.json({ success: true });
  } catch (error) {
    if (error instanceof Error && error.message === REVIEW_NOT_FOUND_ERROR) {
      return Response.json({ error: "Review not found" }, { status: 404 });
    }
    if (error instanceof Error && error.message === REVIEW_FORBIDDEN_ERROR) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
    return Response.json({ error: "Failed to delete review" }, { status: 500 });
  }
}
