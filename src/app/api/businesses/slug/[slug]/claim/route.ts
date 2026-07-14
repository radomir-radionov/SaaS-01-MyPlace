import { isSharedDemoPageSlug } from "@/domains/business/server/ownership";

import {
  requireOwnerRole,
  requireSessionUser,
} from "@/app/api/_lib/business-access-auth";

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
    if (!isSharedDemoPageSlug(slug)) {
      return Response.json(
        { error: "Only shared demo pages can be claimed this way" },
        { status: 400 },
      );
    }

    return Response.json(
      { error: "Demo pages are shared and cannot be claimed" },
      { status: 400 },
    );
  } catch {
    return Response.json({ error: "Failed to claim business" }, { status: 500 });
  }
}
