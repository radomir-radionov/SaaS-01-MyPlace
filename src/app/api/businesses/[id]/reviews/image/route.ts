import { requireShopperRole } from "@/app/api/_lib/business-access-auth";
import { extForReviewImageMime } from "@/domains/business/review-image-constants";
import {
  getBusinessById,
  uploadReviewImage,
} from "@/domains/business/server";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";
import {
  assertImageAllowed,
  contentModerationErrorResponse,
} from "@/shared/lib/moderation";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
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

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return Response.json(
        { error: "Image upload is not available in demo mode" },
        { status: 503 },
      );
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return Response.json({ error: "Expected multipart form data" }, { status: 400 });
    }

    const file = formData.get("file");
    if (!file || typeof file === "string" || !("arrayBuffer" in file)) {
      return Response.json({ error: "Missing file field" }, { status: 400 });
    }

    const mime = file.type || "application/octet-stream";
    if (!extForReviewImageMime(mime)) {
      return Response.json(
        { error: "Only JPEG, PNG, or WebP images are allowed" },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    await assertImageAllowed({
      surface: "review",
      image: { buffer, mime },
    });
    const publicUrl = await uploadReviewImage(supabase, businessId, {
      buffer,
      mime,
      size: file.size,
    });

    return Response.json({ url: publicUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to upload image";
    if (message === "IMAGE_TOO_LARGE") {
      return Response.json({ error: "Image must be 5 MB or smaller" }, { status: 400 });
    }
    if (message === "INVALID_IMAGE_TYPE") {
      return Response.json(
        { error: "Only JPEG, PNG, or WebP images are allowed" },
        { status: 400 },
      );
    }
    const moderationResponse = contentModerationErrorResponse(err);
    if (moderationResponse) return moderationResponse;
    return Response.json({ error: message }, { status: 500 });
  }
}
