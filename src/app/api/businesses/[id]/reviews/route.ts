import { NextRequest } from "next/server";
import {
  createReviewBodySchema,
  reviewSortValues,
  type ReviewSort,
} from "@/domains/business/schemas";
import { requireShopperRole } from "@/app/api/_lib/business-access-auth";
import {
  createReviewForBusiness,
  DUPLICATE_REVIEW_ERROR,
  getBusinessById,
  getReviewStats,
  getReviewsForBusiness,
} from "@/domains/business/server";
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

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const businessId = parseInt(id, 10);
    if (Number.isNaN(businessId)) {
      return Response.json({ error: "Invalid business ID" }, { status: 400 });
    }

    const sort = parseSort(request.nextUrl.searchParams.get("sort"));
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
      getReviewStats(businessId),
      getReviewsForBusiness(businessId, { sort, limit, offset }),
    ]);

    return Response.json({
      averageRating: stats.averageRating,
      totalCount: stats.totalCount,
      reviews: reviewList,
    });
  } catch {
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
    const fingerprint = getRequestFingerprint(request);
    const review = await createReviewForBusiness(businessId, data, fingerprint);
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
    return Response.json({ error: "Failed to submit review" }, { status: 500 });
  }
}
