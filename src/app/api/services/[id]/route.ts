import { after } from "next/server";
import { NextRequest } from "next/server";
import { insertServiceSchema } from "@/domains/business/schemas";
import {
  getBusinessById,
  getServiceById,
  updateService,
  deleteService,
  setServiceStatus,
} from "@/domains/business/server";
import {
  catalogUpdateChangesContent,
  catalogUpdateIsRepublishOnly,
  moderateAndFinalizeCatalogItem,
} from "@/domains/business/server/catalog-item-moderation";
import { requireBusinessAccess } from "@/app/api/_lib/business-access-auth";
import {
  revalidateBusinessCatalogItemPage,
  revalidateBusinessPublicPagesById,
} from "@/shared/lib/revalidation/public-catalog";
import {
  assertTextAllowed,
  contentModerationErrorResponse,
} from "@/shared/lib/moderation";
import { z } from "zod";

type RouteContext = { params: Promise<{ id: string }> };

async function revalidateServicePages(service: {
  businessId: number;
  slug: string;
}) {
  const business = await getBusinessById(service.businessId);
  if (!business) {
    await revalidateBusinessPublicPagesById(service.businessId);
    return;
  }
  revalidateBusinessCatalogItemPage(business.slug, service.slug, "service");
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const numId = parseInt(id, 10);
    if (Number.isNaN(numId)) {
      return Response.json({ error: "Invalid service ID" }, { status: 400 });
    }
    const service = await getServiceById(numId);
    if (!service) {
      return Response.json({ error: "Service not found" }, { status: 404 });
    }
    return Response.json(service);
  } catch {
    return Response.json({ error: "Failed to fetch service" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const numId = parseInt(id, 10);
    if (Number.isNaN(numId)) {
      return Response.json({ error: "Invalid service ID" }, { status: 400 });
    }
    const existing = await getServiceById(numId);
    if (!existing) {
      return Response.json({ error: "Service not found" }, { status: 404 });
    }
    const authz = await requireBusinessAccess(
      existing.businessId,
      "mutate_catalog",
    );
    if (!authz.ok) return authz.response;

    const body = await request.json();
    const updates = insertServiceSchema.partial().parse(body);
    const republishOnly = catalogUpdateIsRepublishOnly(updates);
    const contentChanged = catalogUpdateChangesContent(updates);
    const hideRequested = updates.status === "hidden";

    if (hideRequested) {
      const { status: _sellerStatus, ...restUpdates } = updates;
      const updated = await updateService(numId, restUpdates);
      const service = await setServiceStatus(updated.id, "hidden");
      await revalidateServicePages(service);
      return Response.json(service);
    }

    const needsModeration = contentChanged || republishOnly;
    const { status: _sellerStatus, ...restUpdates } = updates;

    if (needsModeration) {
      const nextName =
        typeof restUpdates.name === "string" ? restUpdates.name : existing.name;
      const nextDescription =
        typeof restUpdates.description === "string"
          ? restUpdates.description
          : existing.description;
      const nextCategory =
        typeof restUpdates.category === "string"
          ? restUpdates.category
          : existing.category;
      await assertTextAllowed({
        surface: "catalog",
        fields: [
          { name: "service name", text: nextName },
          { name: "service description", text: nextDescription },
          { name: "service category", text: nextCategory },
        ],
      });
    }

    const service = await updateService(
      numId,
      needsModeration ? restUpdates : updates,
    );

    if (needsModeration) {
      await setServiceStatus(numId, "pending");
      const pending = { ...service, status: "pending" as const };
      after(async () => {
        await moderateAndFinalizeCatalogItem({
          kind: "service",
          id: pending.id,
          businessId: pending.businessId,
          slug: pending.slug,
          fields: [
            { name: "service name", text: pending.name },
            { name: "service description", text: pending.description },
            { name: "service category", text: pending.category },
          ],
        });
      });
      return Response.json(pending);
    }

    await revalidateServicePages(service);
    return Response.json(service);
  } catch (error) {
    const moderationResponse = contentModerationErrorResponse(error);
    if (moderationResponse) return moderationResponse;
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid service data", details: error.errors },
        { status: 400 },
      );
    }
    return Response.json({ error: "Failed to update service" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const numId = parseInt(id, 10);
    if (Number.isNaN(numId)) {
      return Response.json({ error: "Invalid service ID" }, { status: 400 });
    }
    const existing = await getServiceById(numId);
    if (!existing) {
      return Response.json({ error: "Service not found" }, { status: 404 });
    }
    const authz = await requireBusinessAccess(
      existing.businessId,
      "mutate_catalog",
    );
    if (!authz.ok) return authz.response;

    await deleteService(numId);
    await revalidateServicePages(existing);
    return Response.json({ success: true });
  } catch {
    return Response.json({ error: "Failed to delete service" }, { status: 500 });
  }
}
