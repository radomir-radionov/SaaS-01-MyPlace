import { after } from "next/server";
import { NextRequest } from "next/server";
import { ZodError } from "zod";
import type { CatalogItemStatus, Product, Service } from "@/domains/business/schemas";
import { getBusinessById } from "@/domains/business/server";
import {
  catalogUpdateChangesContent,
  catalogUpdateIsRepublishOnly,
  moderateAndFinalizeCatalogItem,
} from "@/domains/business/server/catalog-item-moderation";
import { requireBusinessAccess } from "@/app/api/_lib/business-access-auth";
import { revalidateBusinessCatalogItemPage } from "@/shared/lib/revalidation/public-catalog";
import { revalidateBusinessPublicPagesById } from "@/domains/business/server/revalidate-public";
import {
  assertTextAllowed,
  contentModerationErrorResponse,
} from "@/shared/lib/moderation";

type RouteContext = { params: Promise<{ id: string }> };

type CatalogItem = Product | Service;

type CatalogItemUpdate = {
  name?: string;
  description?: string;
  category?: string | null;
  status?: "active" | "hidden";
  [key: string]: unknown;
};

type CatalogItemRouteConfig<TItem extends CatalogItem, TUpdate extends CatalogItemUpdate> = {
  kind: "product" | "service";
  label: "product" | "service";
  parseUpdates: (body: unknown) => TUpdate;
  getById: (id: number) => Promise<TItem | undefined>;
  update: (id: number, updates: TUpdate) => Promise<TItem>;
  setStatus: (id: number, status: CatalogItemStatus) => Promise<TItem>;
  deleteById: (id: number) => Promise<void>;
};

async function revalidateCatalogItemPages(
  kind: "product" | "service",
  item: { businessId: number; slug: string },
) {
  const business = await getBusinessById(item.businessId);
  if (!business) {
    await revalidateBusinessPublicPagesById(item.businessId);
    return;
  }
  revalidateBusinessCatalogItemPage(business.slug, item.slug, kind);
}

/**
 * Shared GET/PUT/DELETE handlers for `/api/products/[id]` and `/api/services/[id]`.
 * Behavior must stay identical between the two routes.
 */
export function createCatalogItemRouteHandlers<
  TItem extends CatalogItem,
  TUpdate extends CatalogItemUpdate,
>(config: CatalogItemRouteConfig<TItem, TUpdate>) {
  const {
    kind,
    label,
    parseUpdates,
    getById,
    update,
    setStatus,
    deleteById,
  } = config;

  async function GET(_request: Request, context: RouteContext) {
    try {
      const { id } = await context.params;
      const numId = parseInt(id, 10);
      if (Number.isNaN(numId)) {
        return Response.json({ error: `Invalid ${label} ID` }, { status: 400 });
      }
      const item = await getById(numId);
      if (!item) {
        return Response.json({ error: `${capitalize(label)} not found` }, { status: 404 });
      }
      return Response.json(item);
    } catch {
      return Response.json({ error: `Failed to fetch ${label}` }, { status: 500 });
    }
  }

  async function PUT(request: NextRequest, context: RouteContext) {
    try {
      const { id } = await context.params;
      const numId = parseInt(id, 10);
      if (Number.isNaN(numId)) {
        return Response.json({ error: `Invalid ${label} ID` }, { status: 400 });
      }
      const existing = await getById(numId);
      if (!existing) {
        return Response.json({ error: `${capitalize(label)} not found` }, { status: 404 });
      }
      const authz = await requireBusinessAccess(
        existing.businessId,
        "mutate_catalog",
      );
      if (!authz.ok) return authz.response;

      const body = await request.json();
      const updates = parseUpdates(body);
      const republishOnly = catalogUpdateIsRepublishOnly(updates);
      const contentChanged = catalogUpdateChangesContent(updates);
      const hideRequested = updates.status === "hidden";

      if (hideRequested) {
        const { status: _sellerStatus, ...restUpdates } = updates;
        const updated = await update(numId, restUpdates as TUpdate);
        const item = await setStatus(updated.id, "hidden");
        await revalidateCatalogItemPages(kind, item);
        return Response.json(item);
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
            { name: `${label} name`, text: nextName },
            { name: `${label} description`, text: nextDescription },
            { name: `${label} category`, text: nextCategory },
          ],
        });
      }

      const item = await update(
        numId,
        (needsModeration ? restUpdates : updates) as TUpdate,
      );

      if (needsModeration) {
        await setStatus(numId, "pending");
        const pending = { ...item, status: "pending" as const };
        after(async () => {
          await moderateAndFinalizeCatalogItem({
            kind,
            id: pending.id,
            businessId: pending.businessId,
            slug: pending.slug,
            fields: [
              { name: `${label} name`, text: pending.name },
              { name: `${label} description`, text: pending.description },
              { name: `${label} category`, text: pending.category },
            ],
          });
        });
        return Response.json(pending);
      }

      await revalidateCatalogItemPages(kind, item);
      return Response.json(item);
    } catch (error) {
      const moderationResponse = contentModerationErrorResponse(error);
      if (moderationResponse) return moderationResponse;
      if (error instanceof ZodError) {
        return Response.json(
          { error: `Invalid ${label} data`, details: error.errors },
          { status: 400 },
        );
      }
      return Response.json({ error: `Failed to update ${label}` }, { status: 500 });
    }
  }

  async function DELETE(_request: Request, context: RouteContext) {
    try {
      const { id } = await context.params;
      const numId = parseInt(id, 10);
      if (Number.isNaN(numId)) {
        return Response.json({ error: `Invalid ${label} ID` }, { status: 400 });
      }
      const existing = await getById(numId);
      if (!existing) {
        return Response.json({ error: `${capitalize(label)} not found` }, { status: 404 });
      }
      const authz = await requireBusinessAccess(
        existing.businessId,
        "mutate_catalog",
      );
      if (!authz.ok) return authz.response;

      await deleteById(numId);
      await revalidateCatalogItemPages(kind, existing);
      return Response.json({ success: true });
    } catch {
      return Response.json({ error: `Failed to delete ${label}` }, { status: 500 });
    }
  }

  return { GET, PUT, DELETE };
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
