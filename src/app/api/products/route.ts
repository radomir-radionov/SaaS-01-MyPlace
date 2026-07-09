import { after } from "next/server";
import { NextRequest } from "next/server";
import { insertProductSchema } from "@/domains/business/schemas";
import { createProduct, getProductsByBusinessId } from "@/domains/business/server";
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

    let visibility: "public" | "manage" = "public";
    const session = await requireSessionUser();
    if (session.ok) {
      const authz = await requireBusinessAccess(businessId, "mutate_catalog");
      if (authz.ok) visibility = "manage";
    }

    const list = await getProductsByBusinessId(businessId, {
      limit,
      offset,
      visibility,
    });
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

    const hideOnly = catalogUpdateIsHideOnly(validatedData);
    if (!hideOnly) {
      await assertTextAllowed({
        surface: "catalog",
        fields: [
          { name: "product name", text: validatedData.name },
          { name: "product description", text: validatedData.description },
          { name: "product category", text: validatedData.category },
        ],
      });
    }

    const product = await createProduct({
      ...validatedData,
      status: hideOnly ? "hidden" : undefined,
    });

    if (!hideOnly && product.status === "pending") {
      after(async () => {
        await moderateAndFinalizeCatalogItem({
          kind: "product",
          id: product.id,
          businessId: product.businessId,
          slug: product.slug,
          fields: [
            { name: "product name", text: product.name },
            { name: "product description", text: product.description },
            { name: "product category", text: product.category },
          ],
        });
      });
    }

    return Response.json(product);
  } catch (error) {
    const moderationResponse = contentModerationErrorResponse(error);
    if (moderationResponse) return moderationResponse;
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid product data", details: error.errors },
        { status: 400 },
      );
    }
    return Response.json({ error: "Failed to create product" }, { status: 500 });
  }
}
