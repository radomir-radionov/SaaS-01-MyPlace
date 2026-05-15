import { NextRequest } from "next/server";
import { insertGoodSchema } from "@/domains/business/schemas";
import { createGood, getGoodsByBusinessId } from "@/domains/business/server";
import { requireBusinessAccess } from "@/app/api/_lib/business-access-auth";
import { z } from "zod";

export async function GET(request: NextRequest) {
  try {
    const businessId = parseInt(request.nextUrl.searchParams.get("businessId") ?? "", 10);
    if (Number.isNaN(businessId)) {
      return Response.json({ error: "Invalid business ID" }, { status: 400 });
    }
    const list = await getGoodsByBusinessId(businessId);
    return Response.json(list);
  } catch {
    return Response.json({ error: "Failed to fetch goods" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = insertGoodSchema.parse(body);
    const authz = await requireBusinessAccess(
      validatedData.businessId,
      "mutate_catalog",
    );
    if (!authz.ok) return authz.response;

    const good = await createGood(validatedData);
    return Response.json(good);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid good data", details: error.errors },
        { status: 400 }
      );
    }
    return Response.json({ error: "Failed to create good" }, { status: 500 });
  }
}
