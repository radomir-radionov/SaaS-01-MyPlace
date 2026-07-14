"use client";

import { useCallback } from "react";
import { useLocale } from "next-intl";

import { translateBusinessCategoryForLocale } from "@/domains/business/lib/translate-business-category";

export function useBusinessCategoryLabel(category: string): string {
  const locale = useLocale();
  return translateBusinessCategoryForLocale(category, locale);
}

export function useBusinessCategoryLabelResolver(): (category: string) => string {
  const locale = useLocale();
  return useCallback(
    (category: string) => translateBusinessCategoryForLocale(category, locale),
    [locale],
  );
}
