import {
  assertTextAllowed,
  ContentModerationError,
  ContentModerationUnavailableError,
  type ModerationTextField,
} from "@/shared/lib/moderation";
import {
  getBusinessById,
  setProductStatus,
  setServiceStatus,
} from "@/domains/business/server";
import { revalidateBusinessCatalogItemPage } from "@/shared/lib/revalidation/public-catalog";
import { revalidateBusinessPublicPagesById } from "@/domains/business/server/revalidate-public";

type CatalogKind = "service" | "product";

async function revalidateAfterActive(input: {
  readonly kind: CatalogKind;
  readonly businessId: number;
  readonly slug: string;
}) {
  const business = await getBusinessById(input.businessId);
  if (business) {
    revalidateBusinessCatalogItemPage(business.slug, input.slug, input.kind);
    return;
  }
  await revalidateBusinessPublicPagesById(input.businessId);
}

/**
 * Run text moderation after a catalog item was saved as `pending`.
 * Success → `active` + revalidate. Policy block → `rejected`.
 * Provider outage → leave `pending` and log.
 */
export async function moderateAndFinalizeCatalogItem(input: {
  readonly kind: CatalogKind;
  readonly id: number;
  readonly businessId: number;
  readonly slug: string;
  readonly fields: readonly ModerationTextField[];
}): Promise<void> {
  try {
    await assertTextAllowed({
      surface: "catalog",
      fields: [...input.fields],
    });
    if (input.kind === "service") {
      await setServiceStatus(input.id, "active");
    } else {
      await setProductStatus(input.id, "active");
    }
    await revalidateAfterActive({
      kind: input.kind,
      businessId: input.businessId,
      slug: input.slug,
    });
  } catch (error) {
    if (error instanceof ContentModerationError) {
      if (input.kind === "service") {
        await setServiceStatus(input.id, "rejected");
      } else {
        await setProductStatus(input.id, "rejected");
      }
      return;
    }
    if (error instanceof ContentModerationUnavailableError) {
      console.error(
        "[moderation] Catalog moderation unavailable; leaving item pending:",
        input.kind,
        input.id,
        error.message,
      );
      return;
    }
    console.error(
      "[moderation] Catalog moderation failed unexpectedly:",
      input.kind,
      input.id,
      error,
    );
  }
}

const CONTENT_UPDATE_KEYS = [
  "name",
  "description",
  "category",
  "image",
  "images",
] as const;

/** True when the PATCH body changes moderated content fields. */
export function catalogUpdateChangesContent(
  updates: Readonly<Record<string, unknown>>,
): boolean {
  return CONTENT_UPDATE_KEYS.some((key) => updates[key] !== undefined);
}

/** Hide-only: seller sets hidden without changing content. */
export function catalogUpdateIsHideOnly(
  updates: Readonly<Record<string, unknown>>,
): boolean {
  return (
    updates.status === "hidden" && !catalogUpdateChangesContent(updates)
  );
}

/** Republish intent without content change (hidden/rejected → queue again). */
export function catalogUpdateIsRepublishOnly(
  updates: Readonly<Record<string, unknown>>,
): boolean {
  return (
    updates.status === "active" && !catalogUpdateChangesContent(updates)
  );
}
