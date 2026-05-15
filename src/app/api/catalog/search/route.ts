import { NextRequest } from "next/server";
import { z } from "zod";
import {
  catalogSearchQueryParamSchema,
  catalogSearchResponseSchema,
} from "@/domains/business/schemas";
import { searchPublicCatalog } from "@/domains/business/server";

export async function GET(request: NextRequest) {
  const rawQ = request.nextUrl.searchParams.get("q");
  if (rawQ == null || rawQ.trim() === "") {
    return Response.json({ error: "Missing query parameter `q`" }, { status: 400 });
  }

  try {
    const q = catalogSearchQueryParamSchema.parse(rawQ.replace(/,/g, " "));
    const result = await searchPublicCatalog(q);
    const parsed = catalogSearchResponseSchema.parse(result);
    return Response.json(parsed);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid query", details: error.errors },
        { status: 400 },
      );
    }
    console.error("[api/catalog/search] GET failed:", error);
    return Response.json({ error: "Catalog search failed" }, { status: 500 });
  }
}
