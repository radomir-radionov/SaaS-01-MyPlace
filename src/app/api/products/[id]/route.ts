import { NextRequest } from "next/server";
import { insertProductSchema } from "@/domains/business/schemas";
import { getProductById, updateProduct, deleteProduct } from "@/domains/business/server";
import { requireBusinessAccess } from "@/app/api/_lib/business-access-auth";
import { z } from "zod";

type RouteContext = { params: Promise<{ id: string }> };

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
    const product = await updateProduct(numId, updates);
    return Response.json(product);
  } catch (error) {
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
    return Response.json({ success: true });
  } catch {
    return Response.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
