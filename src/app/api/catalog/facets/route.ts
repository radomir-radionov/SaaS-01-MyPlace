import { catalogFacetsResponseSchema } from "@/domains/business/schemas";
import { listPublicCatalogCategories } from "@/domains/business/server";

export async function GET() {
  try {
    const result = await listPublicCatalogCategories();
    const parsed = catalogFacetsResponseSchema.parse(result);
    return Response.json(parsed);
  } catch (error) {
    console.error("[api/catalog/facets] GET failed:", error);
    return Response.json({ error: "Failed to load catalog facets" }, { status: 500 });
  }
}
