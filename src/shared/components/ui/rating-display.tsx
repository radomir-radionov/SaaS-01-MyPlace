import { Star } from "lucide-react";
import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

const MAX_STARS = 5;
/** Match `StarRating` on the reviews page: amber fill, slate outline when empty. */
const STAR_EMPTY = "fill-transparent text-slate-300";
const STAR_FILLED = "fill-amber-400 text-amber-400";

/** Fill fraction for star at index `i` (0–4) from a 0–5 rating. */
function fillForStar(rating: number, i: number): number {
  return Math.min(1, Math.max(0, rating - i));
}

function StarProportional({ fill }: { fill: number }) {
  const pct = Math.min(1, Math.max(0, fill)) * 100;
  return (
    <span className="relative inline-flex size-4 shrink-0">
      <Star className={cn("size-4 shrink-0", STAR_EMPTY)} aria-hidden />
      <span
        className="absolute left-0 top-0 h-full overflow-hidden"
        style={{ width: `${pct}%` }}
        aria-hidden
      >
        <Star className={cn("size-4 shrink-0", STAR_FILLED)} />
      </span>
    </span>
  );
}

export type RatingDisplayProps = {
  rating: number;
  reviewsCount: number;
  /** When set, shows a trailing “Start a discussion!” link. */
  discussionUrl?: string;
  /** Override default link label (e.g. for i18n). */
  discussionLabel?: string;
  className?: string;
};

function formatRating(r: number): string {
  if (!Number.isFinite(r)) return "0";
  const rounded = Math.round(r * 10) / 10;
  if (Math.abs(rounded - Math.round(rounded)) < 1e-6) {
    return String(Math.round(rounded));
  }
  return rounded.toFixed(1);
}

/**
 * Compact single-row rating line: `4.8 ★★★★☆ (12) Start a discussion!`
 * Five stars fill proportionally to the rating (e.g. 4.8 → four full + one partial), same amber/slate palette as `StarRating`.
 */
export function RatingDisplay({
  rating,
  reviewsCount,
  discussionUrl,
  discussionLabel = "Start a discussion!",
  className,
}: RatingDisplayProps) {
  const safeRating = Number.isFinite(rating) ? Math.min(Math.max(rating, 0), MAX_STARS) : 0;
  const reviewWord = reviewsCount === 1 ? "review" : "reviews";
  const ariaRatingSummary = `Rating ${formatRating(safeRating)} out of ${MAX_STARS} stars, ${reviewsCount} ${reviewWord}`;

  return (
    <div
      className={cn(
        "inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-800",
        className,
      )}
    >
      <span role="img" aria-label={ariaRatingSummary} className="inline-flex max-w-full">
        <span
          aria-hidden
          className="inline-flex shrink-0 flex-nowrap items-center gap-x-1.5"
        >
          <span className="font-semibold tabular-nums text-slate-900">
            {formatRating(safeRating)}
          </span>

          <span className="inline-flex items-center gap-0.5">
            {Array.from({ length: MAX_STARS }, (_, i) => (
              <StarProportional key={i} fill={fillForStar(safeRating, i)} />
            ))}
          </span>

          <span className="tabular-nums text-slate-600">({reviewsCount})</span>
        </span>
      </span>

      {discussionUrl ? (
        <Link
          href={discussionUrl}
          className="shrink-0 font-normal text-muted-foreground transition-colors hover:text-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-1 rounded-sm"
        >
          {discussionLabel}
        </Link>
      ) : null}
    </div>
  );
}
