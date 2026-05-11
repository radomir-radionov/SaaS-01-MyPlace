import { NextRequest } from "next/server";
import { insertBusinessSchema } from "@/domains/business/schemas";
import { createBusiness } from "@/domains/business/server";
import { z } from "zod";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = insertBusinessSchema.parse(body);
    const business = await createBusiness(validatedData);
    return Response.json(business);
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
