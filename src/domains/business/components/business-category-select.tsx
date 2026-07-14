"use client";

import { useId, useMemo } from "react";
import { useTranslations } from "next-intl";

import {
  BUSINESS_CATEGORY_OTHER,
  mergeBusinessCategories,
  orderBusinessCategoriesForSelect,
} from "@/domains/business/business-categories";
import {
  getBusinessCategoryIcon,
  getBusinessCategoryIconClassName,
} from "@/domains/business/business-category-icons";
import { useBusinessCategoryLabelResolver } from "@/domains/business/hooks/use-business-category-label";
import {
  SearchableSelect,
  searchableSelectFooterActionClass,
} from "@/shared/components/ui/searchable-select";
import { cn } from "@/shared/lib/utils";

type BusinessCategorySelectProps = Readonly<{
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  placeholder?: string;
  className?: string;
  /** Include the current value when it is not in the preset list (legacy/custom). */
  includeCustomValue?: boolean;
}>;

export function BusinessCategorySelect({
  value,
  onValueChange,
  disabled = false,
  id,
  "aria-label": ariaLabel,
  placeholder,
  className,
  includeCustomValue = true,
}: BusinessCategorySelectProps) {
  const t = useTranslations("business");
  const fallbackId = useId();
  const inputId = id ?? fallbackId;
  const getCategoryLabel = useBusinessCategoryLabelResolver();

  const { options, pinnedOptions } = useMemo(() => {
    const extra =
      includeCustomValue && value.trim() ? [value.trim()] : [];
    const merged = mergeBusinessCategories(extra).filter(
      (category) => category !== BUSINESS_CATEGORY_OTHER,
    );
    return {
      options: orderBusinessCategoriesForSelect(merged),
      pinnedOptions: [
        {
          value: BUSINESS_CATEGORY_OTHER,
          label: t("otherCategory"),
        },
      ],
    };
  }, [includeCustomValue, t, value]);

  return (
    <SearchableSelect
      id={inputId}
      value={value}
      onValueChange={onValueChange}
      options={options}
      pinnedOptions={pinnedOptions}
      allowCustomValue
      disabled={disabled}
      aria-label={ariaLabel}
      placeholder={placeholder}
      getOptionIcon={(optionValue) => getBusinessCategoryIcon(optionValue)}
      getOptionIconClassName={(optionValue) =>
        getBusinessCategoryIconClassName(optionValue)
      }
      getOptionLabel={getCategoryLabel}
      className={cn("w-full", className)}
      listFooter={
        <button
          type="button"
          className={searchableSelectFooterActionClass}
          onClick={() => {
            const input = document.getElementById(inputId) as HTMLInputElement | null;
            input?.focus();
          }}
        >
          {t("categoryNotListed")}
        </button>
      }
    />
  );
}
