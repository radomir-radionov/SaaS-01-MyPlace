import { NextRequest } from "next/server";
import { z } from "zod";
import {
  catalogPagesResponseSchema,
  catalogSearchCategoryParamSchema,
  catalogSearchKindSchema,
  catalogSearchLocationParamSchema,
} from "@/domains/business/schemas";
import { listPublicCatalogPages } from "@/domains/business/server";

export async function GET(request: NextRequest) {
  const rawKind = request.nextUrl.searchParams.get("kind");
  const rawCategory = request.nextUrl.searchParams.get("category");
  const rawLocation = request.nextUrl.searchParams.get("location");

  try {
    const kind = rawKind ? catalogSearchKindSchema.parse(rawKind) : "all";
    const category =
      rawCategory != null && rawCategory.trim() !== ""
        ? catalogSearchCategoryParamSchema.parse(rawCategory)
        : undefined;
    const location =
      rawLocation != null && rawLocation.trim() !== ""
        ? catalogSearchLocationParamSchema.parse(rawLocation)
        : undefined;

    const result = await listPublicCatalogPages({ kind, category, location });
    const parsed = catalogPagesResponseSchema.parse(result);
    return Response.json(parsed);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid query", details: error.errors },
        { status: 400 },
      );
    }
    console.error("[api/catalog/pages] GET failed:", error);
    return Response.json({ error: "Failed to load catalog pages" }, { status: 500 });
  }
}
