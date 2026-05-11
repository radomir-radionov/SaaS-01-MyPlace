"use client";

import { useCallback, useState } from "react";
import { Star } from "lucide-react";
import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

const STAR_COUNT = 5;
const ORANGE = "text-orange-500 fill-orange-500";
const GRAY = "text-slate-300 fill-slate-200";

export type RatingInlineSummaryProps = {
  /** Average or current rating, 0–5 (half steps supported for display). */
  rating: number;
  reviewsCount: number;
  /** Called with 1–5 when user picks a full-star rating. */
  onRate?: (value: number) => void;
  /** Shown next to the numeric summary. Uses i18n-friendly default. */
  discussionLabel?: string;
  /** If set, “discussion” renders as a link (App Router + next-intl). */
  discussionHref?: string;
  onDiscussionClick?: () => void;
  className?: string;
  starClassName?: string;
};

/** Per-star fill: 0, 0.5, or 1 (rating rounded to nearest half for display). */
function fillsForRating(r: number): number[] {
  const clamped = Math.min(Math.max(r, 0), STAR_COUNT);
  const roundedHalf = Math.round(clamped * 2) / 2;
  return Array.from({ length: STAR_COUNT }, (_, i) => {
    const starIndex = i + 1;
    if (roundedHalf >= starIndex) return 1;
    if (roundedHalf >= starIndex - 0.5) return 0.5;
    return 0;
  });
}

function StarSlot({
  fill,
  sizeClass,
  interactive,
  starIndex,
  onPick,
  onHover,
  onHoverEnd,
}: {
  fill: number;
  sizeClass: string;
  interactive: boolean;
  starIndex: number;
  onPick?: (n: number) => void;
  onHover?: (n: number | null) => void;
  onHoverEnd?: () => void;
}) {
  const pct = fill * 100;

  const starPair = (
    <span className={cn("relative inline-flex", sizeClass)}>
      <Star
        className={cn(sizeClass, "shrink-0", GRAY)}
        strokeWidth={1.5}
        aria-hidden
      />
      <span
        className="absolute left-0 top-0 h-full overflow-hidden"
        style={{ width: `${pct}%` }}
        aria-hidden
      >
        <Star
          className={cn(sizeClass, "shrink-0", ORANGE)}
          strokeWidth={1.5}
        />
      </span>
    </span>
  );

  if (!interactive || !onPick) {
    return (
      <span className="inline-flex" aria-hidden>
        {starPair}
      </span>
    );
  }

  return (
    <button
      type="button"
      className="inline-flex rounded p-0.5 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/80 focus-visible:ring-offset-1"
      aria-label={`Rate ${starIndex} out of ${STAR_COUNT} stars`}
      onMouseEnter={() => onHover?.(starIndex)}
      onMouseLeave={() => onHoverEnd?.()}
      onFocus={() => onHover?.(starIndex)}
      onBlur={() => onHoverEnd?.()}
      onClick={() => onPick(starIndex)}
    >
      {starPair}
    </button>
  );
}

/**
 * Compact inline row: stars (with optional half stars) + `rating (reviewsCount)` + discussion link.
 * Interactive when `onRate` is provided (hover highlights prospective rating).
 */
export function RatingInlineSummary({
  rating,
  reviewsCount,
  onRate,
  discussionLabel = "Start discussion",
  discussionHref,
  onDiscussionClick,
  className,
  starClassName = "h-5 w-5",
}: RatingInlineSummaryProps) {
  const [hoverValue, setHoverValue] = useState<number | null>(null);

  const effectiveForStars =
    onRate != null && hoverValue != null ? hoverValue : rating;

  const fills = fillsForRating(effectiveForStars);

  const handleHover = useCallback((n: number | null) => {
    setHoverValue(n);
  }, []);

  const handleHoverEnd = useCallback(() => {
    setHoverValue(null);
  }, []);

  const interactive = onRate != null;

  const ratingLabel =
    Math.abs(rating - Math.round(rating)) < 1e-6
      ? String(Math.round(rating))
      : rating.toFixed(1);
  const summaryText = `${ratingLabel} (${reviewsCount})`;

  const discussionNode =
    discussionHref != null ? (
      <Link
        href={discussionHref}
        className="text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded"
      >
        {discussionLabel}
      </Link>
    ) : onDiscussionClick != null ? (
      <button
        type="button"
        onClick={onDiscussionClick}
        className="text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded"
      >
        {discussionLabel}
      </button>
    ) : null;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-800",
        className,
      )}
    >
      <div
        className="flex items-center gap-0.5"
        role={interactive ? "radiogroup" : "img"}
        aria-label={
          interactive
            ? `Rate from 1 to ${STAR_COUNT} stars. Shown average ${rating} from ${reviewsCount} reviews`
            : `Rating ${rating} out of ${STAR_COUNT}, ${reviewsCount} reviews`
        }
      >
        {fills.map((fill, i) => (
          <StarSlot
            key={i}
            fill={fill}
            sizeClass={starClassName}
            interactive={interactive}
            starIndex={i + 1}
            onPick={onRate}
            onHover={handleHover}
            onHoverEnd={handleHoverEnd}
          />
        ))}
      </div>

      <span className="text-sm font-medium tabular-nums" aria-hidden>
        {summaryText}
      </span>

      {discussionNode}
    </div>
  );
}
