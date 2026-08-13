"use client";

import { useState, type ReactNode } from "react";
import { Loader2, Search } from "lucide-react";
import {
  CatalogBrowseKindToggle,
  CATALOG_TOOLBAR_BROWSE_KINDS,
  type CatalogToolbarBrowseKind,
} from "@/domains/business/components/catalog-browse-kind-toggle";
import { Input } from "@/shared/components/ui/input";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { CatalogClearButton } from "@/domains/business/components/catalog-clear-button";
import {
  CatalogFilterFields,
  CatalogFiltersMenu,
  type CatalogFilterFieldsProps,
} from "@/domains/business/components/catalog-filters-menu";
import { cn } from "@/shared/lib/utils";
import { shellMobileHeaderInnerClassName } from "@/shared/components/shell-mobile-header";

export { CATALOG_TOOLBAR_BROWSE_KINDS, type CatalogToolbarBrowseKind } from "@/domains/business/components/catalog-browse-kind-toggle";

const DEFAULT_KIND_OPTIONS = CATALOG_TOOLBAR_BROWSE_KINDS;

export type CatalogSearchToolbarProps = Readonly<{
  inputId: string;
  input: string;
  onInputChange: (value: string) => void;
  searchLabel: string;
  searchPlaceholder: string;
  isLoading?: boolean;
  loadingLabel?: string;

  onClearAll: () => void;
  clearAllLabel: string;
  clearShortLabel: string;
  hasActiveSearchOrFilters: boolean;

  showCategoryLocation?: boolean;
  filterFields?: CatalogFilterFieldsProps;
  filtersToggleLabel?: string;

  showKindToggle?: boolean;
  kind?: CatalogToolbarBrowseKind;
  onKindChange?: (value: CatalogToolbarBrowseKind) => void;
  kindOptions?: readonly CatalogToolbarBrowseKind[];
  browseKindLabels?: Record<CatalogToolbarBrowseKind, string>;
  browseKindAriaLabel?: string;

  secondaryRow?: ReactNode;

  variant?: "card" | "unified";
  leadingSlot?: ReactNode;
  trailingSlot?: ReactNode;
  /** Renders inside the search field on the right (e.g. brand mark when header is scrolled away). */
  searchEndSlot?: ReactNode;
  /** On mobile, show Pages/Services/Products inside the filters menu instead of a second row. */
  embedKindInFilters?: boolean;
  /** Show the mobile filters menu without category/location fields (kind/price only). */
  mobileFiltersMenu?: boolean;
  /** Baseline kind for active-filter badge when kind is embedded in the menu. */
  kindFilterDefault?: CatalogToolbarBrowseKind;
  priceRangeInput?: string;
  onPriceRangeInputChange?: (value: string) => void;
  priceRangeLabel?: string;
  priceRangePlaceholder?: string;
  /** On unified mobile, move price range into the filters menu. */
  embedPriceInFilters?: boolean;
}>;

export function CatalogSearchToolbar({
  inputId,
  input,
  onInputChange,
  searchLabel,
  searchPlaceholder,
  isLoading = false,
  loadingLabel,
  onClearAll,
  clearAllLabel,
  clearShortLabel,
  hasActiveSearchOrFilters,
  showCategoryLocation = false,
  filterFields,
  filtersToggleLabel,
  showKindToggle = false,
  kind,
  onKindChange,
  kindOptions = DEFAULT_KIND_OPTIONS,
  browseKindLabels,
  browseKindAriaLabel,
  secondaryRow,
  variant = "card",
  leadingSlot,
  trailingSlot,
  searchEndSlot,
  embedKindInFilters = false,
  mobileFiltersMenu = false,
  kindFilterDefault = "businesses",
  priceRangeInput,
  onPriceRangeInputChange,
  priceRangeLabel,
  priceRangePlaceholder,
  embedPriceInFilters = false,
}: CatalogSearchToolbarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeFilterCount =
    (showCategoryLocation && filterFields
      ? (filterFields.category.length > 0 ? 1 : 0) +
        (filterFields.location.length > 0 ? 1 : 0)
      : 0) +
    (embedKindInFilters && kind != null && kind !== kindFilterDefault ? 1 : 0) +
    (embedPriceInFilters && (priceRangeInput?.trim().length ?? 0) > 0 ? 1 : 0);

  const showMobileFiltersMenu =
    mobileFiltersMenu || (showCategoryLocation && filterFields != null);
  const showDesktopFilterRow =
    showMobileFiltersMenu || (showKindToggle && kind != null && onKindChange != null);

  const hasRowsBelowSearch =
    variant === "card" && (showDesktopFilterRow || secondaryRow != null);
  const isUnified = variant === "unified";
  const showMobileKindRow =
    showKindToggle &&
    kind != null &&
    onKindChange != null &&
    browseKindLabels != null &&
    !embedKindInFilters;

  if (isUnified) {
    return (
      <div
        className={shellMobileHeaderInnerClassName}
        role="search"
      >
        {leadingSlot ? <div className="shrink-0">{leadingSlot}</div> : null}
        <label className="relative flex min-w-0 flex-1 items-center">
          <span className="sr-only">{searchLabel}</span>
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={2}
            aria-hidden
          />
          <Input
            id={inputId}
            name="q"
            type="search"
            role="searchbox"
            value={input}
            onChange={(event) => onInputChange(event.target.value)}
            placeholder={searchPlaceholder}
            className="h-8 w-full min-w-0 border-0 bg-transparent pl-8 pr-1 text-sm shadow-none focus-visible:ring-0"
            autoComplete="off"
          />
        </label>

        {isLoading ? (
          <Loader2
            className="size-4 shrink-0 animate-spin text-muted-foreground"
            aria-hidden
          />
        ) : null}

        {showMobileFiltersMenu ? (
          <CatalogFiltersMenu
            open={filtersOpen}
            onOpenChange={setFiltersOpen}
            toggleLabel={filtersToggleLabel ?? ""}
            activeFilterCount={activeFilterCount}
            iconOnly
            className="shrink-0 border-0 bg-transparent shadow-none"
            kind={embedKindInFilters ? kind : undefined}
            onKindChange={embedKindInFilters ? onKindChange : undefined}
            browseKindLabels={embedKindInFilters ? browseKindLabels : undefined}
            browseKindAriaLabel={embedKindInFilters ? browseKindAriaLabel : undefined}
            kindOptions={embedKindInFilters ? kindOptions : undefined}
            priceRangeInput={embedPriceInFilters ? priceRangeInput : undefined}
            onPriceRangeInputChange={
              embedPriceInFilters ? onPriceRangeInputChange : undefined
            }
            priceRangeLabel={embedPriceInFilters ? priceRangeLabel : undefined}
            priceRangePlaceholder={
              embedPriceInFilters ? priceRangePlaceholder : undefined
            }
            {...(filterFields ?? {})}
          />
        ) : null}

        {trailingSlot ? <div className="shrink-0">{trailingSlot}</div> : null}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex w-full min-w-0 flex-col",
        !isUnified &&
          "rounded-lg border border-border bg-card px-2.5 shadow-xs min-[375px]:px-3 md:px-4",
      )}
    >
      <div className="flex min-w-0 items-center gap-2 py-2 min-[375px]:py-2.5 md:py-3">
        {leadingSlot ? (
          <div className="shrink-0">{leadingSlot}</div>
        ) : null}
        <div className="relative min-w-0 flex-1">
          <label
            className={cn(
              "relative flex min-w-0 rounded-md bg-muted/40",
              isUnified && "rounded-lg bg-muted/50",
            )}
          >
            <span className="sr-only">{searchLabel}</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={2}
              aria-hidden
            />
            <Input
              id={inputId}
              name="q"
              type="search"
              role="searchbox"
              value={input}
              onChange={(event) => onInputChange(event.target.value)}
              placeholder={searchPlaceholder}
              className={cn(
                "h-9 w-full border-0 bg-transparent pl-9 shadow-none focus-visible:ring-0",
                searchEndSlot ? "pr-11" : "pr-2",
              )}
              autoComplete="off"
            />
          </label>
          {searchEndSlot ? (
            <div className="absolute right-1.5 top-1/2 z-10 -translate-y-1/2">
              {searchEndSlot}
            </div>
          ) : null}
        </div>

        {isLoading ? (
          <span
            className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground"
            role="status"
            aria-live="polite"
          >
            <Loader2 className="size-4 animate-spin" aria-hidden />
            <span className="sr-only">{loadingLabel}</span>
            <Skeleton className="hidden h-3 w-20 rounded-full sm:block" aria-hidden />
          </span>
        ) : null}

        {showMobileFiltersMenu ? (
          <div className="flex shrink-0 items-center gap-2 lg:hidden">
            <CatalogFiltersMenu
              open={filtersOpen}
              onOpenChange={setFiltersOpen}
              toggleLabel={filtersToggleLabel ?? ""}
              activeFilterCount={activeFilterCount}
              className="relative"
              kind={embedKindInFilters ? kind : undefined}
              onKindChange={embedKindInFilters ? onKindChange : undefined}
              browseKindLabels={
                embedKindInFilters ? browseKindLabels : undefined
              }
              browseKindAriaLabel={
                embedKindInFilters ? browseKindAriaLabel : undefined
              }
              kindOptions={embedKindInFilters ? kindOptions : undefined}
              priceRangeInput={embedPriceInFilters ? priceRangeInput : undefined}
              onPriceRangeInputChange={
                embedPriceInFilters ? onPriceRangeInputChange : undefined
              }
              priceRangeLabel={embedPriceInFilters ? priceRangeLabel : undefined}
              priceRangePlaceholder={
                embedPriceInFilters ? priceRangePlaceholder : undefined
              }
              {...(filterFields ?? {})}
            />
          </div>
        ) : null}

        {hasActiveSearchOrFilters && !isUnified ? (
          <CatalogClearButton
            onClick={onClearAll}
            ariaLabel={clearAllLabel}
            label={clearShortLabel}
          />
        ) : null}

        {trailingSlot ? (
          <div className="shrink-0">{trailingSlot}</div>
        ) : null}
      </div>

      {hasRowsBelowSearch ? (
        <div className="flex min-w-0 flex-col gap-2 border-t border-border/60 py-2 min-[375px]:py-2.5 md:py-3">
          {showMobileKindRow ? (
            <div className="flex min-w-0 flex-col gap-2 lg:hidden">
              <CatalogBrowseKindToggle
                value={kind}
                onChange={onKindChange}
                labels={browseKindLabels}
                ariaLabel={browseKindAriaLabel ?? ""}
                kindOptions={kindOptions}
                className="w-full"
              />
            </div>
          ) : null}

          {showDesktopFilterRow ? (
            <div className="hidden min-w-0 flex-wrap items-center gap-2 lg:flex">
              {showCategoryLocation && filterFields != null ? (
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <CatalogFilterFields {...filterFields} layout="inline" />
                </div>
              ) : null}
              {showKindToggle &&
              kind != null &&
              onKindChange != null &&
              browseKindLabels != null ? (
                <CatalogBrowseKindToggle
                  value={kind}
                  onChange={onKindChange}
                  labels={browseKindLabels}
                  ariaLabel={browseKindAriaLabel ?? ""}
                  kindOptions={kindOptions}
                />
              ) : null}
            </div>
          ) : null}

          {secondaryRow ? <div className="min-w-0">{secondaryRow}</div> : null}
        </div>
      ) : null}
    </div>
  );
}
