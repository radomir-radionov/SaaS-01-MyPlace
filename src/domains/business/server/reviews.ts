import {
  type Review,
  type ReviewPublic,
  type CreateReviewBody,
  type UpdateReviewBody,
  type ReviewItemKind,
  type ReviewSort,
} from "@/domains/business/schemas";
import { REVIEW_EDIT_WINDOW_MS } from "@/domains/business/lib/review-edit-window";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";
import {
  isCatalogTablePermissionDenied,
  warnCatalogGrantMissingOnce,
} from "@/domains/business/server/catalog-grants";

type ReviewRow = {
  id: number;
  business_id: number;
  item_kind: ReviewItemKind | null;
  item_id: number | null;
  rating: number;
  comment: string;
  image_urls: string[] | null;
  author_name: string | null;
  author_user_id: string | null;
  submitter_fingerprint: string;
  owner_reply: string | null;
  owner_replied_at: string | null;
  created_at: string;
};

function mapReview(row: ReviewRow): Review {
  return {
    id: row.id,
    businessId: row.business_id,
    itemKind: row.item_kind,
    itemId: row.item_id,
    rating: row.rating,
    comment: row.comment,
    imageUrls: (row.image_urls ?? []).filter((value) => value.trim().length > 0),
    authorName: row.author_name,
    authorUserId: row.author_user_id,
    submitterFingerprint: row.submitter_fingerprint,
    ownerReply: row.owner_reply ?? null,
    ownerRepliedAt: row.owner_replied_at
      ? new Date(row.owner_replied_at)
      : null,
    createdAt: new Date(row.created_at),
  };
}

const demoReviews: Review[] = [
  {
    id: 1,
    businessId: 1,
    itemKind: null,
    itemId: null,
    rating: 5,
    comment: "Best cut I've had in years.",
    imageUrls: [],
    authorName: "Sam",
    authorUserId: null,
    submitterFingerprint: "seed-fp-demo-salon-1",
    ownerReply: null,
    ownerRepliedAt: null,
    createdAt: new Date(Date.now() - 5 * 86400000),
  },
  {
    id: 2,
    businessId: 1,
    itemKind: null,
    itemId: null,
    rating: 4,
    comment: "Great color and friendly stylists.",
    imageUrls: [],
    authorName: "Nina",
    authorUserId: null,
    submitterFingerprint: "seed-fp-demo-salon-2",
    ownerReply: null,
    ownerRepliedAt: null,
    createdAt: new Date(Date.now() - 2 * 86400000),
  },
  {
    id: 3,
    businessId: 2,
    itemKind: null,
    itemId: null,
    rating: 5,
    comment: "Incredible line work and a spotless studio.",
    imageUrls: [],
    authorName: "Alex",
    authorUserId: null,
    submitterFingerprint: "seed-fp-demo-tattoo-1",
    ownerReply: null,
    ownerRepliedAt: null,
    createdAt: new Date(Date.now() - 3 * 86400000),
  },
  {
    id: 4,
    businessId: 3,
    itemKind: null,
    itemId: null,
    rating: 5,
    comment: "Beautiful gifts — the cutting board is stunning.",
    imageUrls: [],
    authorName: "Hanna",
    authorUserId: null,
    submitterFingerprint: "seed-fp-demo-craftsman-1",
    ownerReply: null,
    ownerRepliedAt: null,
    createdAt: new Date(Date.now() - 86400000),
  },
];

/** Used by `deleteBusiness` demo path so reviews stay in this module. */
export function removeDemoReviewsForBusiness(businessId: number): void {
  for (let i = demoReviews.length - 1; i >= 0; i--) {
    if (demoReviews[i]!.businessId === businessId) {
      demoReviews.splice(i, 1);
    }
  }
}

const DUPLICATE_REVIEW_ERROR = "DUPLICATE_REVIEW_WITHIN_WINDOW";

function toPublicReview(row: Review): ReviewPublic {
  const { submitterFingerprint: _fp, ...rest } = row;
  return rest;
}

function sortDemoReviews(list: Review[], sort: ReviewSort): Review[] {
  const copy = [...list];
  if (sort === "highest") {
    copy.sort(
      (a, b) =>
        b.rating - a.rating || b.createdAt.getTime() - a.createdAt.getTime(),
    );
  } else if (sort === "lowest") {
    copy.sort(
      (a, b) =>
        a.rating - b.rating || b.createdAt.getTime() - a.createdAt.getTime(),
    );
  } else {
    copy.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
  return copy;
}

type ReviewScope = { itemKind: ReviewItemKind; itemId: number } | null;

function getReviewScopeFromCreateBody(body: CreateReviewBody): ReviewScope {
  if (body.itemKind == null || body.itemId == null) return null;
  return { itemKind: body.itemKind, itemId: body.itemId };
}

function matchesReviewScope(review: Review, scope: ReviewScope): boolean {
  if (!scope) {
    return review.itemKind == null && review.itemId == null;
  }
  return review.itemKind === scope.itemKind && review.itemId === scope.itemId;
}

async function ensureReviewScopeItemExists(
  businessId: number,
  scope: ReviewScope,
): Promise<void> {
  if (!scope) return;
  const sb = getSupabaseAdmin();
  if (!sb) {
    const { getServiceById, getProductById } = await import("./index");
    const item =
      scope.itemKind === "service"
        ? await getServiceById(scope.itemId)
        : await getProductById(scope.itemId);
    if (!item || item.businessId !== businessId) {
      throw new Error("Review target item not found");
    }
    return;
  }
  const table = scope.itemKind === "service" ? "services" : "products";
  const { data, error } = await sb
    .from(table)
    .select("id")
    .eq("id", scope.itemId)
    .eq("business_id", businessId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Review target item not found");
}

export async function getReviewStats(
  businessId: number,
  scope: ReviewScope = null,
): Promise<{ averageRating: number | null; totalCount: number }> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const list = demoReviews.filter(
      (r) => r.businessId === businessId && matchesReviewScope(r, scope),
    );
    if (list.length === 0) {
      return { averageRating: null, totalCount: 0 };
    }
    const sum = list.reduce((acc, r) => acc + r.rating, 0);
    return {
      averageRating: sum / list.length,
      totalCount: list.length,
    };
  }
  let statsQuery = sb
    .from("reviews")
    .select("rating", { count: "exact" })
    .eq("business_id", businessId);
  if (scope) {
    statsQuery = statsQuery
      .eq("item_kind", scope.itemKind)
      .eq("item_id", scope.itemId);
  } else {
    statsQuery = statsQuery.is("item_kind", null).is("item_id", null);
  }
  const { data, error, count } = await statsQuery;
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      const list = demoReviews.filter(
        (r) => r.businessId === businessId && matchesReviewScope(r, scope),
      );
      if (list.length === 0) {
        return { averageRating: null, totalCount: 0 };
      }
      const sum = list.reduce((acc, r) => acc + r.rating, 0);
      return {
        averageRating: sum / list.length,
        totalCount: list.length,
      };
    }
    throw new Error(error.message);
  }
  const total = count ?? 0;
  if (!data?.length || total === 0) {
    return { averageRating: null, totalCount: total };
  }
  const sum = data.reduce((acc, r) => acc + Number(r.rating), 0);
  return {
    averageRating: sum / data.length,
    totalCount: total,
  };
}

export async function getReviewsForBusiness(
  businessId: number,
  options: {
    sort: ReviewSort;
    limit: number;
    offset: number;
    scope?: ReviewScope;
  },
): Promise<ReviewPublic[]> {
  const { sort, limit, offset, scope = null } = options;
  const sb = getSupabaseAdmin();
  if (!sb) {
    const list = demoReviews.filter(
      (r) => r.businessId === businessId && matchesReviewScope(r, scope),
    );
    const sorted = sortDemoReviews(list, sort);
    return sorted.slice(offset, offset + limit).map(toPublicReview);
  }
  let q = sb
    .from("reviews")
    .select("*")
    .eq("business_id", businessId);
  if (scope) {
    q = q.eq("item_kind", scope.itemKind).eq("item_id", scope.itemId);
  } else {
    q = q.is("item_kind", null).is("item_id", null);
  }
  if (sort === "highest") {
    q = q.order("rating", { ascending: false }).order("created_at", {
      ascending: false,
    });
  } else if (sort === "lowest") {
    q = q.order("rating", { ascending: true }).order("created_at", {
      ascending: false,
    });
  } else {
    q = q.order("created_at", { ascending: false });
  }
  const { data, error } = await q.range(offset, offset + limit - 1);
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      const list = demoReviews.filter(
        (r) => r.businessId === businessId && matchesReviewScope(r, scope),
      );
      const sorted = sortDemoReviews(list, sort);
      return sorted.slice(offset, offset + limit).map(toPublicReview);
    }
    throw new Error(error.message);
  }
  return ((data as ReviewRow[]) ?? []).map((r) => toPublicReview(mapReview(r)));
}

async function hasRecentReviewFromFingerprint(
  businessId: number,
  scope: ReviewScope,
  fingerprint: string,
  windowMs: number,
): Promise<boolean> {
  const since = new Date(Date.now() - windowMs);
  const sb = getSupabaseAdmin();
  if (!sb) {
    return demoReviews.some(
      (r) =>
        r.businessId === businessId &&
        matchesReviewScope(r, scope) &&
        r.submitterFingerprint === fingerprint &&
        r.createdAt >= since,
    );
  }
  let duplicateQuery = sb
    .from("reviews")
    .select("id")
    .eq("business_id", businessId);
  if (scope) {
    duplicateQuery = duplicateQuery
      .eq("item_kind", scope.itemKind)
      .eq("item_id", scope.itemId);
  } else {
    duplicateQuery = duplicateQuery.is("item_kind", null).is("item_id", null);
  }
  const { data, error } = await duplicateQuery
    .eq("submitter_fingerprint", fingerprint)
    .gte("created_at", since.toISOString())
    .limit(1)
    .maybeSingle();
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      return demoReviews.some(
        (r) =>
          r.businessId === businessId &&
          matchesReviewScope(r, scope) &&
          r.submitterFingerprint === fingerprint &&
          r.createdAt >= since,
      );
    }
    throw new Error(error.message);
  }
  return data != null;
}

export { DUPLICATE_REVIEW_ERROR };

export async function createReviewForBusiness(
  businessId: number,
  body: CreateReviewBody,
  fingerprint: string,
  authorUserId: string | null = null,
): Promise<ReviewPublic> {
  const scope = getReviewScopeFromCreateBody(body);
  await ensureReviewScopeItemExists(businessId, scope);
  const windowMs = 24 * 60 * 60 * 1000;
  if (
    await hasRecentReviewFromFingerprint(
      businessId,
      scope,
      fingerprint,
      windowMs,
    )
  ) {
    throw new Error(DUPLICATE_REVIEW_ERROR);
  }

  const sb = getSupabaseAdmin();
  if (!sb) {
    const { getBusinessById } = await import("./index");
    const b = await getBusinessById(businessId);
    if (!b) {
      throw new Error("Business not found");
    }
    const nextId = demoReviews.length
      ? Math.max(...demoReviews.map((r) => r.id)) + 1
      : 1;
    const created: Review = {
      id: nextId,
      businessId,
      itemKind: scope?.itemKind ?? null,
      itemId: scope?.itemId ?? null,
      rating: body.rating,
      comment: body.comment,
      imageUrls: body.imageUrls,
      authorName: body.authorName,
      authorUserId,
      submitterFingerprint: fingerprint,
      ownerReply: null,
      ownerRepliedAt: null,
      createdAt: new Date(),
    };
    demoReviews.push(created);
    return toPublicReview(created);
  }

  const { data, error } = await sb
    .from("reviews")
    .insert({
      business_id: businessId,
      item_kind: scope?.itemKind ?? null,
      item_id: scope?.itemId ?? null,
      rating: body.rating,
      comment: body.comment,
      author_name: body.authorName,
      author_user_id: authorUserId,
      submitter_fingerprint: fingerprint,
      image_urls: body.imageUrls,
    })
    .select()
    .single();
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      const { getBusinessById } = await import("./index");
      const b = await getBusinessById(businessId);
      if (!b) {
        throw new Error("Business not found");
      }
      const nextId = demoReviews.length
        ? Math.max(...demoReviews.map((r) => r.id)) + 1
        : 1;
      const created: Review = {
        id: nextId,
        businessId,
        itemKind: scope?.itemKind ?? null,
        itemId: scope?.itemId ?? null,
        rating: body.rating,
        comment: body.comment,
        imageUrls: body.imageUrls,
        authorName: body.authorName,
        authorUserId,
        submitterFingerprint: fingerprint,
        ownerReply: null,
        ownerRepliedAt: null,
        createdAt: new Date(),
      };
      demoReviews.push(created);
      return toPublicReview(created);
    }
    throw new Error(error.message);
  }
  return toPublicReview(mapReview(data as ReviewRow));
}

export const REVIEW_EDIT_EXPIRED_ERROR = "REVIEW_EDIT_WINDOW_EXPIRED";
export const REVIEW_NOT_FOUND_ERROR = "REVIEW_NOT_FOUND";
export const REVIEW_FORBIDDEN_ERROR = "REVIEW_FORBIDDEN";

export async function updateReviewForBusiness(
  businessId: number,
  reviewId: number,
  body: UpdateReviewBody,
  userId: string,
): Promise<ReviewPublic> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const index = demoReviews.findIndex(
      (review) => review.id === reviewId && review.businessId === businessId,
    );
    if (index < 0) {
      throw new Error(REVIEW_NOT_FOUND_ERROR);
    }
    const existing = demoReviews[index]!;
    if (existing.authorUserId !== userId) {
      throw new Error(REVIEW_FORBIDDEN_ERROR);
    }
    if (Date.now() - existing.createdAt.getTime() >= REVIEW_EDIT_WINDOW_MS) {
      throw new Error(REVIEW_EDIT_EXPIRED_ERROR);
    }
    const updated: Review = {
      ...existing,
      rating: body.rating,
      comment: body.comment,
      imageUrls: body.imageUrls,
    };
    demoReviews[index] = updated;
    return toPublicReview(updated);
  }

  const { data: existing, error: fetchError } = await sb
    .from("reviews")
    .select("*")
    .eq("id", reviewId)
    .eq("business_id", businessId)
    .maybeSingle();
  if (fetchError) {
    throw new Error(fetchError.message);
  }
  if (!existing) {
    throw new Error(REVIEW_NOT_FOUND_ERROR);
  }

  const mapped = mapReview(existing as ReviewRow);
  if (mapped.authorUserId !== userId) {
    throw new Error(REVIEW_FORBIDDEN_ERROR);
  }
  if (Date.now() - mapped.createdAt.getTime() >= REVIEW_EDIT_WINDOW_MS) {
    throw new Error(REVIEW_EDIT_EXPIRED_ERROR);
  }

  const { data, error } = await sb
    .from("reviews")
    .update({
      rating: body.rating,
      comment: body.comment,
      image_urls: body.imageUrls,
    })
    .eq("id", reviewId)
    .eq("business_id", businessId)
    .select()
    .single();
  if (error) {
    throw new Error(error.message);
  }
  return toPublicReview(mapReview(data as ReviewRow));
}

/** Author may delete their own review at any time (no edit-window limit). */
export async function deleteReviewForBusiness(
  businessId: number,
  reviewId: number,
  userId: string,
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const index = demoReviews.findIndex(
      (review) => review.id === reviewId && review.businessId === businessId,
    );
    if (index < 0) {
      throw new Error(REVIEW_NOT_FOUND_ERROR);
    }
    const existing = demoReviews[index]!;
    if (existing.authorUserId !== userId) {
      throw new Error(REVIEW_FORBIDDEN_ERROR);
    }
    demoReviews.splice(index, 1);
    return;
  }

  const { data: existing, error: fetchError } = await sb
    .from("reviews")
    .select("*")
    .eq("id", reviewId)
    .eq("business_id", businessId)
    .maybeSingle();
  if (fetchError) {
    throw new Error(fetchError.message);
  }
  if (!existing) {
    throw new Error(REVIEW_NOT_FOUND_ERROR);
  }

  const mapped = mapReview(existing as ReviewRow);
  if (mapped.authorUserId !== userId) {
    throw new Error(REVIEW_FORBIDDEN_ERROR);
  }

  const { error } = await sb
    .from("reviews")
    .delete()
    .eq("id", reviewId)
    .eq("business_id", businessId);
  if (error) {
    throw new Error(error.message);
  }
}

export async function replyToReviewAsOwner(
  businessId: number,
  reviewId: number,
  ownerUserId: string,
  reply: string,
): Promise<ReviewPublic> {
  const { isBusinessOwnedByUser } = await import("./ownership");
  const owns = await isBusinessOwnedByUser(businessId, ownerUserId);
  if (!owns) {
    throw new Error(REVIEW_FORBIDDEN_ERROR);
  }

  const repliedAt = new Date();
  const sb = getSupabaseAdmin();
  if (!sb) {
    const index = demoReviews.findIndex(
      (review) => review.id === reviewId && review.businessId === businessId,
    );
    if (index < 0) {
      throw new Error(REVIEW_NOT_FOUND_ERROR);
    }
    const existing = demoReviews[index]!;
    const updated: Review = {
      ...existing,
      ownerReply: reply,
      ownerRepliedAt: repliedAt,
    };
    demoReviews[index] = updated;
    return toPublicReview(updated);
  }

  const { data: existing, error: fetchError } = await sb
    .from("reviews")
    .select("id")
    .eq("id", reviewId)
    .eq("business_id", businessId)
    .maybeSingle();
  if (fetchError) {
    throw new Error(fetchError.message);
  }
  if (!existing) {
    throw new Error(REVIEW_NOT_FOUND_ERROR);
  }

  const { data, error } = await sb
    .from("reviews")
    .update({
      owner_reply: reply,
      owner_replied_at: repliedAt.toISOString(),
    })
    .eq("id", reviewId)
    .eq("business_id", businessId)
    .select()
    .single();
  if (error) {
    throw new Error(error.message);
  }
  return toPublicReview(mapReview(data as ReviewRow));
}
