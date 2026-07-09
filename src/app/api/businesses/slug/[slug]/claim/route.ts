import {
  claimDemoBusinessIfUnowned,
  CLAIMABLE_DEMO_SLUG,
  listBusinessesOwnedByUser,
} from "@/domains/business/server/ownership";
import {
  requireOwnerRole,
  requireSessionUser,
} from "@/app/api/_lib/business-access-auth";
import { requireOwnerWithinPageLimit } from "@/app/api/_lib/owner-page-limit";
import { revalidateBusinessPublicPages } from "@/shared/lib/revalidation/public-catalog";

type RouteContext = { params: Promise<{ slug: string }> };

export async function POST(_request: Request, context: RouteContext) {
  try {
    const session = await requireSessionUser();
    if (!session.ok) return session.response;

    const ownerCheck = await requireOwnerRole();
    if (!ownerCheck.ok) return ownerCheck.response;
    if (ownerCheck.role !== "owner") {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const { slug } = await context.params;
    if (slug !== CLAIMABLE_DEMO_SLUG) {
      return Response.json(
        { error: "Only the demo page can be claimed this way" },
        { status: 400 },
      );
    }

    const owned = await listBusinessesOwnedByUser(session.userId);
    const alreadyOwnsTarget = owned.some((business) => business.slug === slug);
    if (!alreadyOwnsTarget) {
      const pageLimit = await requireOwnerWithinPageLimit(
        session.userId,
        ownerCheck.role,
      );
      if (!pageLimit.ok) return pageLimit.response;
    }

    const result = await claimDemoBusinessIfUnowned(slug, session.userId);
    if (!result.ok) {
      const status =
        result.reason === "not_found"
          ? 404
          : result.reason === "already_owned"
            ? 409
            : 400;
      return Response.json({ error: result.reason }, { status });
    }

    revalidateBusinessPublicPages(slug, { includeHome: true });

    return Response.json({
      businessId: result.businessId,
      alreadyOwned: result.alreadyOwned,
    });
  } catch {
    return Response.json({ error: "Failed to claim business" }, { status: 500 });
  }
}
