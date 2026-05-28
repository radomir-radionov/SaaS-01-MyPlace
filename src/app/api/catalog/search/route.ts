import { NextRequest } from "next/server";
import { z } from "zod";
import {
  catalogPaginationQuerySchema,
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
  const rawCategory = request.nextUrl.searchParams.getAll("category");
  const rawLocation = request.nextUrl.searchParams.getAll("location");
  const rawLimit = request.nextUrl.searchParams.get("limit");
  const rawOffset = request.nextUrl.searchParams.get("offset");

  try {
    const q = catalogSearchQueryParamSchema.parse(rawQ.replace(/,/g, " "));
    const kind = rawKind
      ? catalogSearchKindSchema.parse(rawKind)
      : "all";
    const category =
      rawCategory.length > 0
        ? rawCategory
            .flatMap((entry) => entry.split(","))
            .map((entry) => entry.trim())
            .filter(Boolean)
            .map((entry) => catalogSearchCategoryParamSchema.parse(entry))
        : undefined;
    const location =
      rawLocation.length > 0
        ? rawLocation
            .flatMap((entry) => entry.split(","))
            .map((entry) => entry.trim())
            .filter(Boolean)
            .map((entry) => catalogSearchLocationParamSchema.parse(entry))
        : undefined;
    const pagination = catalogPaginationQuerySchema.parse({
      limit: rawLimit ?? undefined,
      offset: rawOffset ?? undefined,
    });

    const result = await searchPublicCatalog(q, {
      kind,
      category,
      location,
      limit: pagination.limit,
      offset: pagination.offset,
    });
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
