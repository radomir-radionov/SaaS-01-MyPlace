import { NextRequest } from "next/server";
import { z } from "zod";
import {
  catalogSearchCategoryParamSchema,
  catalogSearchKindSchema,
  catalogSearchLocationParamSchema,
  catalogSearchQueryParamSchema,
  catalogSearchResponseSchema,
} from "@/domains/business/schemas";
import { searchPublicCatalog } from "@/domains/business/server";

export async function GET(request: NextRequest) {
  const rawQ = request.nextUrl.searchParams.get("q");
  if (rawQ == null || rawQ.trim() === "") {
    return Response.json({ error: "Missing query parameter `q`" }, { status: 400 });
  }

  const rawKind = request.nextUrl.searchParams.get("kind");
  const rawCategory = request.nextUrl.searchParams.get("category");
  const rawLocation = request.nextUrl.searchParams.get("location");

  try {
    const q = catalogSearchQueryParamSchema.parse(rawQ.replace(/,/g, " "));
    const kind = rawKind
      ? catalogSearchKindSchema.parse(rawKind)
      : "all";
    const category =
      rawCategory != null && rawCategory.trim() !== ""
        ? catalogSearchCategoryParamSchema.parse(rawCategory)
        : undefined;
    const location =
      rawLocation != null && rawLocation.trim() !== ""
        ? catalogSearchLocationParamSchema.parse(rawLocation)
        : undefined;

    const result = await searchPublicCatalog(q, { kind, category, location });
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
