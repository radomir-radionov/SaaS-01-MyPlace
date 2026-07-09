import { after } from "next/server";
import { NextRequest } from "next/server";
import { insertProductSchema } from "@/domains/business/schemas";
import {
  getBusinessById,
  getProductById,
  updateProduct,
  deleteProduct,
  setProductStatus,
} from "@/domains/business/server";
import {
  catalogUpdateChangesContent,
  catalogUpdateIsRepublishOnly,
  moderateAndFinalizeCatalogItem,
} from "@/domains/business/server/catalog-item-moderation";
import { requireBusinessAccess } from "@/app/api/_lib/business-access-auth";
import {
  revalidateBusinessCatalogItemPage,
  revalidateBusinessPublicPagesById,
} from "@/shared/lib/revalidation/public-catalog";
import {
  assertTextAllowed,
  contentModerationErrorResponse,
} from "@/shared/lib/moderation";
import { z } from "zod";

type RouteContext = { params: Promise<{ id: string }> };

async function revalidateProductPages(product: {
  businessId: number;
  slug: string;
}) {
  const business = await getBusinessById(product.businessId);
  if (!business) {
    await revalidateBusinessPublicPagesById(product.businessId);
    return;
  }
  revalidateBusinessCatalogItemPage(business.slug, product.slug, "product");
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const numId = parseInt(id, 10);
    if (Number.isNaN(numId)) {
      return Response.json({ error: "Invalid product ID" }, { status: 400 });
    }
    const product = await getProductById(numId);
    if (!product) {
      return Response.json({ error: "Product not found" }, { status: 404 });
    }
    return Response.json(product);
  } catch {
    return Response.json({ error: "Failed to fetch product" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const numId = parseInt(id, 10);
    if (Number.isNaN(numId)) {
      return Response.json({ error: "Invalid product ID" }, { status: 400 });
    }
    const existing = await getProductById(numId);
    if (!existing) {
      return Response.json({ error: "Product not found" }, { status: 404 });
    }
    const authz = await requireBusinessAccess(
      existing.businessId,
      "mutate_catalog",
    );
    if (!authz.ok) return authz.response;

    const body = await request.json();
    const updates = insertProductSchema.partial().parse(body);
    const republishOnly = catalogUpdateIsRepublishOnly(updates);
    const contentChanged = catalogUpdateChangesContent(updates);
    const hideRequested = updates.status === "hidden";

    if (hideRequested) {
      const { status: _sellerStatus, ...restUpdates } = updates;
      const updated = await updateProduct(numId, restUpdates);
      const product = await setProductStatus(updated.id, "hidden");
      await revalidateProductPages(product);
      return Response.json(product);
    }

    const needsModeration = contentChanged || republishOnly;
    const { status: _sellerStatus, ...restUpdates } = updates;

    if (needsModeration) {
      const nextName =
        typeof restUpdates.name === "string" ? restUpdates.name : existing.name;
      const nextDescription =
        typeof restUpdates.description === "string"
          ? restUpdates.description
          : existing.description;
      const nextCategory =
        typeof restUpdates.category === "string"
          ? restUpdates.category
          : existing.category;
      await assertTextAllowed({
        surface: "catalog",
        fields: [
          { name: "product name", text: nextName },
          { name: "product description", text: nextDescription },
          { name: "product category", text: nextCategory },
        ],
      });
    }

    const product = await updateProduct(
      numId,
      needsModeration ? restUpdates : updates,
    );

    if (needsModeration) {
      await setProductStatus(numId, "pending");
      const pending = { ...product, status: "pending" as const };
      after(async () => {
        await moderateAndFinalizeCatalogItem({
          kind: "product",
          id: pending.id,
          businessId: pending.businessId,
          slug: pending.slug,
          fields: [
            { name: "product name", text: pending.name },
            { name: "product description", text: pending.description },
            { name: "product category", text: pending.category },
          ],
        });
      });
      return Response.json(pending);
    }

    await revalidateProductPages(product);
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
    return Response.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const numId = parseInt(id, 10);
    if (Number.isNaN(numId)) {
      return Response.json({ error: "Invalid product ID" }, { status: 400 });
    }
    const existing = await getProductById(numId);
    if (!existing) {
      return Response.json({ error: "Product not found" }, { status: 404 });
    }
    const authz = await requireBusinessAccess(
      existing.businessId,
      "mutate_catalog",
    );
    if (!authz.ok) return authz.response;

    await deleteProduct(numId);
    await revalidateProductPages(existing);
    return Response.json({ success: true });
  } catch {
    return Response.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
