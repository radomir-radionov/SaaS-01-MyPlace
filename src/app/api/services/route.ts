import { NextRequest } from "next/server";
import { insertServiceSchema } from "@/domains/business/schemas";
import { createService, getBusinessById, getServicesByBusinessId } from "@/domains/business/server";
import { requireBusinessAccess } from "@/app/api/_lib/business-access-auth";
import { requireOwnerWithinServiceLimit } from "@/app/api/_lib/owner-subscription-guards";
import {
  revalidateBusinessCatalogItemPage,
  revalidateBusinessPublicPagesById,
} from "@/shared/lib/revalidation/public-catalog";
import { z } from "zod";

const servicesQuerySchema = z.object({
  businessId: z.coerce.number().int().positive(),
  limit: z.coerce.number().int().min(1).max(40).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const parsed = servicesQuerySchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams.entries()),
    );
    if (!parsed.success) {
      return Response.json(
        { error: "Invalid query params", details: parsed.error.errors },
        { status: 400 },
      );
    }
    const { businessId, limit, offset } = parsed.data;
    const list = await getServicesByBusinessId(businessId, { limit, offset });
    return Response.json(list);
  } catch {
    return Response.json({ error: "Failed to fetch services" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = insertServiceSchema.parse(body);
    const authz = await requireBusinessAccess(
      validatedData.businessId,
      "mutate_catalog",
    );
    if (!authz.ok) return authz.response;

    const limitCheck = await requireOwnerWithinServiceLimit(
      authz.userId,
      authz.role,
    );
    if (!limitCheck.ok) return limitCheck.response;

    const service = await createService(validatedData);
    const business = await getBusinessById(service.businessId);
    if (business) {
      revalidateBusinessCatalogItemPage(business.slug, service.slug, "service");
    } else {
      await revalidateBusinessPublicPagesById(service.businessId);
    }
    return Response.json(service);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid service data", details: error.errors },
        { status: 400 }
      );
    }
    return Response.json({ error: "Failed to create service" }, { status: 500 });
  }
}
