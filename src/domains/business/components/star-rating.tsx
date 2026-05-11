import { Star } from "lucide-react";
import { cn } from "@/shared/lib/utils";

type StarRatingProps = {
  value: number;
  onChange?: (rating: number) => void;
  readOnly?: boolean;
  size?: "sm" | "md";
  className?: string;
};

export function StarRating({
  value,
  onChange,
  readOnly,
  size = "md",
  className,
}: StarRatingProps) {
  const sizeClass = size === "sm" ? "size-4" : "size-5";

  return (
    <div
      className={cn("flex items-center gap-0.5", className)}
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
            className="p-0.5 rounded transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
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
}
