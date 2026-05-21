import { NextRequest } from "next/server";
import { insertProductSchema } from "@/domains/business/schemas";
import { createProduct, getProductsByBusinessId } from "@/domains/business/server";
import { requireBusinessAccess } from "@/app/api/_lib/business-access-auth";
import { requireOwnerWithinProductLimit } from "@/app/api/_lib/owner-subscription-guards";
import { z } from "zod";

export async function GET(request: NextRequest) {
  try {
    const businessId = parseInt(request.nextUrl.searchParams.get("businessId") ?? "", 10);
    if (Number.isNaN(businessId)) {
      return Response.json({ error: "Invalid business ID" }, { status: 400 });
    }
    const list = await getProductsByBusinessId(businessId);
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
