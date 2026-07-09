import { NextRequest } from "next/server";
import {
  createReviewBodySchema,
  reviewItemKindSchema,
  reviewSortValues,
  type ReviewItemKind,
  type ReviewSort,
} from "@/domains/business/schemas";
import { requireShopperRole } from "@/app/api/_lib/business-access-auth";
import {
  assertReviewImageUrlsAllowed,
  INVALID_REVIEW_IMAGE_URL_ERROR,
} from "@/domains/business/review-image-constants";
import {
  createReviewForBusiness,
  DUPLICATE_REVIEW_ERROR,
  getBusinessById,
  getReviewStats,
  getReviewsForBusiness,
} from "@/domains/business/server";
import { revalidateBusinessPublicPages } from "@/shared/lib/revalidation/public-catalog";
import {
  assertTextAllowed,
  contentModerationErrorResponse,
} from "@/shared/lib/moderation";
import { createHash } from "node:crypto";
import { z } from "zod";

function getRequestFingerprint(request: Request): string {
  const forwarded = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  const ip = forwarded || request.headers.get("x-real-ip") || "unknown";
  const ua = request.headers.get("user-agent") || "";
  return createHash("sha256").update(`${ip}|${ua}`).digest("hex");
}

type RouteContext = { params: Promise<{ id: string }> };

function parseSort(value: string | null): ReviewSort {
  if (value && (reviewSortValues as readonly string[]).includes(value)) {
    return value as ReviewSort;
  }
  return "newest";
}

function parseReviewScopeFromQuery(params: URLSearchParams): {
  itemKind: ReviewItemKind;
  itemId: number;
} | null {
  const itemKindRaw = params.get("itemKind");
  const itemIdRaw = params.get("itemId");
  if (!itemKindRaw && !itemIdRaw) return null;
  if (!itemKindRaw || !itemIdRaw) {
    throw new Error("itemKind and itemId must be provided together");
  }
  const itemKind = reviewItemKindSchema.parse(itemKindRaw);
  const itemId = z.coerce.number().int().positive().parse(itemIdRaw);
  return { itemKind, itemId };
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const businessId = parseInt(id, 10);
    if (Number.isNaN(businessId)) {
      return Response.json({ error: "Invalid business ID" }, { status: 400 });
    }

    const sort = parseSort(request.nextUrl.searchParams.get("sort"));
    const scope = parseReviewScopeFromQuery(request.nextUrl.searchParams);
    const limitRaw = parseInt(
      request.nextUrl.searchParams.get("limit") ?? "50",
      10,
    );
    const offsetRaw = parseInt(
      request.nextUrl.searchParams.get("offset") ?? "0",
      10,
    );
    const limit = Math.min(Math.max(Number.isNaN(limitRaw) ? 50 : limitRaw, 1), 100);
    const offset = Math.max(Number.isNaN(offsetRaw) ? 0 : offsetRaw, 0);

    const [stats, reviewList] = await Promise.all([
      getReviewStats(businessId, scope),
      getReviewsForBusiness(businessId, { sort, limit, offset, scope }),
    ]);

    return Response.json({
      averageRating: stats.averageRating,
      totalCount: stats.totalCount,
      reviews: reviewList,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid review scope", details: error.issues },
        { status: 400 },
      );
    }
    if (error instanceof Error && error.message.includes("itemKind")) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    return Response.json({ error: "Failed to fetch reviews" }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const shopperCheck = await requireShopperRole();
    if (!shopperCheck.ok) return shopperCheck.response;

    const { id } = await context.params;
    const businessId = parseInt(id, 10);
    if (Number.isNaN(businessId)) {
      return Response.json({ error: "Invalid business ID" }, { status: 400 });
    }

    const business = await getBusinessById(businessId);
    if (!business) {
      return Response.json({ error: "Business not found" }, { status: 404 });
    }

    const body = await request.json();
    const data = createReviewBodySchema.parse(body);
    assertReviewImageUrlsAllowed(data.imageUrls, businessId);
    await assertTextAllowed({
      surface: "review",
      fields: [
        { name: "review comment", text: data.comment },
        { name: "review author name", text: data.authorName },
      ],
    });
    const fingerprint = getRequestFingerprint(request);
    const review = await createReviewForBusiness(
      businessId,
      data,
      fingerprint,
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
    if (error instanceof Error && error.message === DUPLICATE_REVIEW_ERROR) {
      return Response.json(
        { error: "You already submitted a review recently. Try again later." },
        { status: 429 },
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
    if (error instanceof Error && error.message === "Review target item not found") {
      return Response.json({ error: error.message }, { status: 404 });
    }
    const moderationResponse = contentModerationErrorResponse(error);
    if (moderationResponse) return moderationResponse;
    return Response.json({ error: "Failed to submit review" }, { status: 500 });
  }
}
