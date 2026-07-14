"use client";

import { useBusinessCategoryLabel } from "@/domains/business/hooks/use-business-category-label";
import { cn } from "@/shared/lib/utils";

type BusinessCategoryLabelProps = Readonly<{
  category: string;
  className?: string;
}>;

export function BusinessCategoryLabel({
  category,
  className,
}: BusinessCategoryLabelProps) {
  const label = useBusinessCategoryLabel(category);
  return <span className={className}>{label}</span>;
}
