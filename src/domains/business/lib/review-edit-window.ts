import type { ReviewPublic } from "@/domains/business/schemas";

/** How long after posting the author may edit their review. */
export const REVIEW_EDIT_WINDOW_MS = 10 * 60 * 1000;

export function getReviewCreatedAtMs(createdAt: Date | string): number {
  const date = typeof createdAt === "string" ? new Date(createdAt) : createdAt;
  return date.getTime();
}

export function isReviewEditableByAuthor(
  review: Pick<ReviewPublic, "authorUserId" | "createdAt">,
  userId: string | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (!userId || !review.authorUserId || review.authorUserId !== userId) {
    return false;
  }
  return nowMs - getReviewCreatedAtMs(review.createdAt) < REVIEW_EDIT_WINDOW_MS;
}

/** Authors may delete their own review at any time. */
export function isReviewDeletableByAuthor(
  review: Pick<ReviewPublic, "authorUserId">,
  userId: string | null | undefined,
): boolean {
  return Boolean(userId && review.authorUserId && review.authorUserId === userId);
}

export function getReviewEditRemainingMs(
  review: Pick<ReviewPublic, "createdAt">,
  nowMs: number = Date.now(),
): number {
  const elapsed = nowMs - getReviewCreatedAtMs(review.createdAt);
  return Math.max(0, REVIEW_EDIT_WINDOW_MS - elapsed);
}
