import { NextRequest } from "next/server";
import { insertBusinessSchema, toBusinessPublic } from "@/domains/business/schemas";
import { createBusiness } from "@/domains/business/server";
import { insertBusinessMember } from "@/domains/business/server/membership";
import { requireSessionUser } from "@/app/api/_lib/business-member-auth";
import { z } from "zod";

export async function POST(request: NextRequest) {
  try {
    const session = await requireSessionUser();
    if (!session.ok) return session.response;

    const body = await request.json();
    const validatedData = insertBusinessSchema.parse(body);
    const business = await createBusiness(validatedData);
    await insertBusinessMember(session.userId, business.id, "admin");
    return Response.json(toBusinessPublic(business));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid business data", details: error.errors },
        { status: 400 }
      );
    }
    return Response.json({ error: "Failed to create business" }, { status: 500 });
  }
}
