import { after } from "next/server";
import { NextRequest } from "next/server";
import { insertServiceSchema } from "@/domains/business/schemas";
import {
  createService,
  getServicesByBusinessId,
} from "@/domains/business/server";
import {
  catalogUpdateIsHideOnly,
  moderateAndFinalizeCatalogItem,
} from "@/domains/business/server/catalog-item-moderation";
import {
  requireBusinessAccess,
  requireSessionUser,
} from "@/app/api/_lib/business-access-auth";
import {
  assertTextAllowed,
  contentModerationErrorResponse,
} from "@/shared/lib/moderation";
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

    let visibility: "public" | "manage" = "public";
    const session = await requireSessionUser();
    if (session.ok) {
      const authz = await requireBusinessAccess(businessId, "mutate_catalog");
      if (authz.ok) visibility = "manage";
    }

    const list = await getServicesByBusinessId(businessId, {
      limit,
      offset,
      visibility,
    });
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

    const hideOnly = catalogUpdateIsHideOnly(validatedData);
    if (!hideOnly) {
      await assertTextAllowed({
        surface: "catalog",
        fields: [
          { name: "service name", text: validatedData.name },
          { name: "service description", text: validatedData.description },
          { name: "service category", text: validatedData.category },
        ],
      });
    }

    const service = await createService({
      ...validatedData,
      status: hideOnly ? "hidden" : undefined,
    });

    if (!hideOnly && service.status === "pending") {
      after(async () => {
        await moderateAndFinalizeCatalogItem({
          kind: "service",
          id: service.id,
          businessId: service.businessId,
          slug: service.slug,
          fields: [
            { name: "service name", text: service.name },
            { name: "service description", text: service.description },
            { name: "service category", text: service.category },
          ],
        });
      });
    }

    return Response.json(service);
  } catch (error) {
    const moderationResponse = contentModerationErrorResponse(error);
    if (moderationResponse) return moderationResponse;
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid service data", details: error.errors },
        { status: 400 },
      );
    }
    return Response.json({ error: "Failed to create service" }, { status: 500 });
  }
}
