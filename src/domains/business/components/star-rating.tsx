import { Star } from "lucide-react";
import { formatAverageRating } from "@/domains/business/components/catalogue-rating-utils";
import { cn } from "@/shared/lib/utils";

type StarRatingProps = {
  value: number;
  onChange?: (rating: number) => void;
  readOnly?: boolean;
  size?: "sm" | "md";
  className?: string;
  /** Show numeric value beside stars (read-only display). */
  showValue?: boolean;
};

export function StarRating({
  value,
  onChange,
  readOnly,
  size = "md",
  className,
  showValue = false,
}: StarRatingProps) {
  const sizeClass = size === "sm" ? "size-4" : "size-5";
  const valueClass = size === "sm" ? "text-xs" : "text-sm";

  const stars = (
    <div
      className="flex items-center gap-0.5"
      role={readOnly ? undefined : "radiogroup"}
      aria-label={readOnly ? undefined : "Rating"}
    >
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= value;
        const star = (
          <Star
            className={cn(
              sizeClass,
              filled
                ? "fill-amber-400 text-amber-400"
                : "fill-transparent text-slate-300",
            )}
            aria-hidden
          />
        );
        if (readOnly) {
          return (
            <span key={n} className="inline-flex">
              {star}
            </span>
          );
        }
        return (
          <button
            key={n}
            type="button"
            className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            onClick={() => onChange?.(n)}
            aria-label={`${n} of 5 stars`}
            aria-pressed={filled}
          >
            {star}
          </button>
        );
      })}
    </div>
  );

  if (readOnly && showValue) {
    return (
      <div
        className={cn("flex items-center gap-1.5", className)}
        aria-label={`${formatAverageRating(value)} out of 5`}
      >
        {stars}
        <span className={cn("font-semibold tabular-nums text-brand-text", valueClass)}>
          {formatAverageRating(value)}
        </span>
      </div>
    );
  }

  return <div className={cn("flex items-center", className)}>{stars}</div>;
}
