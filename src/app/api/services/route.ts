import { NextRequest } from "next/server";
import { insertServiceSchema } from "@/domains/business/schemas";
import { createService, getServicesByBusinessId } from "@/domains/business/server";
import { requireBusinessAccess } from "@/app/api/_lib/business-access-auth";
import { requireOwnerWithinServiceLimit } from "@/app/api/_lib/owner-subscription-guards";
import { z } from "zod";

export async function GET(request: NextRequest) {
  try {
    const businessId = parseInt(request.nextUrl.searchParams.get("businessId") ?? "", 10);
    if (Number.isNaN(businessId)) {
      return Response.json({ error: "Invalid business ID" }, { status: 400 });
    }
    const list = await getServicesByBusinessId(businessId);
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
