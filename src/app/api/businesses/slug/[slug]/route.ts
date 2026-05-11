import { getBusinessBySlug } from "@/domains/business/server";

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { slug } = await context.params;
    const business = await getBusinessBySlug(slug);
    if (!business) {
      return Response.json({ error: "Business not found" }, { status: 404 });
    }
    return Response.json(business);
  } catch {
    return Response.json({ error: "Failed to fetch business" }, { status: 500 });
  }
}
