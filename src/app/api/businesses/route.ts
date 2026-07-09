import { NextRequest } from "next/server";
import { insertBusinessSchema, toBusinessPublic } from "@/domains/business/schemas";
import { createBusiness } from "@/domains/business/server";
import {
  requireOwnerRole,
  requireSessionUser,
} from "@/app/api/_lib/business-access-auth";
import { requireOwnerWithinPageLimit } from "@/app/api/_lib/owner-page-limit";
import { revalidateBusinessPublicPages } from "@/shared/lib/revalidation/public-catalog";
import {
  assertTextAllowed,
  contentModerationErrorResponse,
} from "@/shared/lib/moderation";
import { z } from "zod";

export async function POST(request: NextRequest) {
  try {
    const session = await requireSessionUser();
    if (!session.ok) return session.response;

    const ownerCheck = await requireOwnerRole();
    if (!ownerCheck.ok) return ownerCheck.response;
    if (ownerCheck.role !== "owner") {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const pageLimit = await requireOwnerWithinPageLimit(
      session.userId,
      ownerCheck.role,
    );
    if (!pageLimit.ok) return pageLimit.response;

    const body = await request.json();
    const validatedData = insertBusinessSchema.parse(body);
    await assertTextAllowed({
      surface: "business",
      fields: [
        { name: "business name", text: validatedData.name },
        { name: "business description", text: validatedData.description },
        { name: "business category", text: validatedData.category },
        { name: "business address", text: validatedData.address },
        { name: "business hours", text: validatedData.businessHours },
        ...(validatedData.socialLinks ?? []).map((link) => ({
          name: "social link label",
          text: link.name,
        })),
      ],
    });
    const business = await createBusiness(validatedData, session.userId);
    revalidateBusinessPublicPages(business.slug, { includeHome: true });
    return Response.json(toBusinessPublic(business));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid business data", details: error.errors },
        { status: 400 }
      );
    }
    const moderationResponse = contentModerationErrorResponse(error);
    if (moderationResponse) return moderationResponse;
    return Response.json({ error: "Failed to create business" }, { status: 500 });
  }
}
