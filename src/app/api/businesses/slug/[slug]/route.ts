import { toBusinessPublic } from "@/domains/business/schemas";
import { getSessionUser } from "@/domains/auth/server/get-session-user";
import { getBusinessBySlug } from "@/domains/business/server";
import { isBusinessOwnedByUser } from "@/domains/business/server/ownership";
import { isBusinessPageActive } from "@/domains/business/server/page-active";

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { slug } = await context.params;
  try {
    const business = await getBusinessBySlug(slug);
    if (!business) {
      return Response.json({ error: "Business not found" }, { status: 404 });
    }

    const pageActive = await isBusinessPageActive(business.id);
    if (!pageActive) {
      const sessionUser = await getSessionUser();
      const canPreview =
        sessionUser != null &&
        (await isBusinessOwnedByUser(business.id, sessionUser.id));
      if (!canPreview) {
        return Response.json({ error: "Business not found" }, { status: 404 });
      }
    }

    return Response.json(toBusinessPublic(business));
  } catch (error) {
    console.error(`[api/businesses/slug/${slug}] GET failed:`, error);
    return Response.json(
      { error: "Failed to fetch business" },
      { status: 500 },
    );
  }
}
