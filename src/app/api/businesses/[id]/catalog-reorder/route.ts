import { NextRequest } from "next/server";
import { z } from "zod";

import { requireBusinessAccess } from "@/app/api/_lib/business-access-auth";
import { catalogReorderBodySchema } from "@/domains/business/schemas";
import {
  CatalogReorderError,
  reorderCatalogItems,
} from "@/domains/business/server";
import { revalidateBusinessPublicPagesById } from "@/domains/business/server/revalidate-public";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const businessId = parseInt(id, 10);
    if (Number.isNaN(businessId)) {
      return Response.json({ error: "Invalid business ID" }, { status: 400 });
    }

    const authz = await requireBusinessAccess(businessId, "mutate_catalog");
    if (!authz.ok) return authz.response;

    const body = catalogReorderBodySchema.parse(await request.json());
    const category =
      body.category === null || body.category.trim() === ""
        ? null
        : body.category.trim();

    await reorderCatalogItems({
      businessId,
      kind: body.kind,
      category,
      orderedIds: body.orderedIds,
    });

    await revalidateBusinessPublicPagesById(businessId);

    return Response.json({ success: true });
  } catch (error) {
    if (error instanceof CatalogReorderError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid reorder payload", details: error.errors },
        { status: 400 },
      );
    }
    return Response.json({ error: "Failed to reorder catalog" }, { status: 500 });
  }
}
