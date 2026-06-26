import { NextRequest } from "next/server";
import { insertBusinessSchema, toBusinessPublic } from "@/domains/business/schemas";
import {
  deleteBusiness,
  getBusinessById,
  updateBusiness,
} from "@/domains/business/server";
import { countDefinedCatalogCategorySlots } from "@/domains/business/lib/catalog-category-slots";
import { requireBusinessAccess } from "@/app/api/_lib/business-access-auth";
import { ownerLimitResponse } from "@/app/api/_lib/owner-subscription-guards";
import { getOwnerSubscriptionSummary } from "@/domains/auth/server/owner-subscription";
import { revalidateBusinessPublicPages } from "@/shared/lib/revalidation/public-catalog";
import { z } from "zod";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const numId = parseInt(id, 10);
    if (Number.isNaN(numId)) {
      return Response.json({ error: "Invalid business ID" }, { status: 400 });
    }
    const business = await getBusinessById(numId);
    if (!business) {
      return Response.json({ error: "Business not found" }, { status: 404 });
    }
    return Response.json(toBusinessPublic(business));
  } catch {
    return Response.json({ error: "Failed to fetch business" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const numId = parseInt(id, 10);
    if (Number.isNaN(numId)) {
      return Response.json({ error: "Invalid business ID" }, { status: 400 });
    }
    const authz = await requireBusinessAccess(numId, "update_business");
    if (!authz.ok) return authz.response;

    const body = await request.json();
    const updates = insertBusinessSchema.partial().parse(body);

    if (updates.catalogCategories !== undefined && authz.role === "owner") {
      const existing = await getBusinessById(numId);
      const previousSlots = countDefinedCatalogCategorySlots(
        existing?.catalogCategories,
      );
      const nextSlots = countDefinedCatalogCategorySlots(updates.catalogCategories);
      if (nextSlots > previousSlots) {
        const summary = await getOwnerSubscriptionSummary(authz.userId, "owner");
        const projectedCategories =
          summary.usage.categories - previousSlots + nextSlots;
        if (projectedCategories > summary.limits.maxCategories) {
          return ownerLimitResponse({
            code: "OWNER_LIMIT_CATEGORIES",
            limit: summary.limits.maxCategories,
            current: summary.usage.categories,
          });
        }
      }
    }

    const business = await updateBusiness(numId, updates);
    revalidateBusinessPublicPages(business.slug);
    return Response.json(toBusinessPublic(business));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid business data", details: error.errors },
        { status: 400 }
      );
    }
    return Response.json({ error: "Failed to update business" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const numId = parseInt(id, 10);
    if (Number.isNaN(numId)) {
      return Response.json({ error: "Invalid business ID" }, { status: 400 });
    }
    const existing = await getBusinessById(numId);
    if (!existing) {
      return Response.json({ error: "Business not found" }, { status: 404 });
    }
    const authz = await requireBusinessAccess(numId, "delete_business");
    if (!authz.ok) return authz.response;

    await deleteBusiness(numId);
    revalidateBusinessPublicPages(existing.slug, { includeHome: true });
    return Response.json({ success: true });
  } catch {
    return Response.json({ error: "Failed to delete business" }, { status: 500 });
  }
}
