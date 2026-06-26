import { NextRequest } from "next/server";
import { insertProductSchema } from "@/domains/business/schemas";
import { createProduct, getBusinessById, getProductsByBusinessId } from "@/domains/business/server";
import { requireBusinessAccess } from "@/app/api/_lib/business-access-auth";
import { requireOwnerWithinProductLimit } from "@/app/api/_lib/owner-subscription-guards";
import {
  revalidateBusinessCatalogItemPage,
  revalidateBusinessPublicPagesById,
} from "@/shared/lib/revalidation/public-catalog";
import { z } from "zod";

const productsQuerySchema = z.object({
  businessId: z.coerce.number().int().positive(),
  limit: z.coerce.number().int().min(1).max(40).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const parsed = productsQuerySchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams.entries()),
    );
    if (!parsed.success) {
      return Response.json(
        { error: "Invalid query params", details: parsed.error.errors },
        { status: 400 },
      );
    }
    const { businessId, limit, offset } = parsed.data;
    const list = await getProductsByBusinessId(businessId, { limit, offset });
    return Response.json(list);
  } catch {
    return Response.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = insertProductSchema.parse(body);
    const authz = await requireBusinessAccess(
      validatedData.businessId,
      "mutate_catalog",
    );
    if (!authz.ok) return authz.response;

    const limitCheck = await requireOwnerWithinProductLimit(
      authz.userId,
      authz.role,
    );
    if (!limitCheck.ok) return limitCheck.response;

    const product = await createProduct(validatedData);
    const business = await getBusinessById(product.businessId);
    if (business) {
      revalidateBusinessCatalogItemPage(business.slug, product.slug, "product");
    } else {
      await revalidateBusinessPublicPagesById(product.businessId);
    }
    return Response.json(product);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid product data", details: error.errors },
        { status: 400 }
      );
    }
    return Response.json({ error: "Failed to create product" }, { status: 500 });
  }
}
