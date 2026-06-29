"use client";

import { ArrowUpDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import type { ReviewSort } from "@/domains/business/schemas";
import { cn } from "@/shared/lib/utils";

export type BusinessReviewsSortControlProps = Readonly<{
  sort: ReviewSort;
  onSortChange: (sort: ReviewSort) => void;
  id?: string;
  compact?: boolean;
  className?: string;
}>;

export function BusinessReviewsSortControl({
  sort,
  onSortChange,
  id = "review-sort",
  compact = false,
  className,
}: BusinessReviewsSortControlProps) {
  const t = useTranslations("business.reviews");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          size="icon"
          className={cn(
            "shrink-0 border-brand-border text-brand-muted hover:text-brand-text",
            compact ? "size-7" : "size-8",
            className,
          )}
          aria-label={t("sortLabel")}
        >
          <ArrowUpDown className={compact ? "size-3.5" : "size-4"} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[10.5rem]">
        <DropdownMenuRadioGroup
          value={sort}
          onValueChange={(value) => onSortChange(value as ReviewSort)}
        >
          <DropdownMenuRadioItem value="newest">
            {t("sortNewest")}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="highest">
            {t("sortHighest")}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="lowest">
            {t("sortLowest")}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
