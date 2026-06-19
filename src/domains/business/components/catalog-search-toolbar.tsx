"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowUpDown, Loader2, Search } from "lucide-react";
import { SegmentedControl } from "@/shared/components/segmented-control";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { CatalogClearButton } from "@/domains/business/components/catalog-clear-button";
import {
  CatalogFilterFields,
  CatalogFiltersMenu,
  type CatalogFilterFieldsProps,
} from "@/domains/business/components/catalog-filters-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";

export type CatalogResultSort = "newest" | "highest" | "lowest";

export const CATALOG_TOOLBAR_BROWSE_KINDS = [
  "businesses",
  "services",
  "products",
] as const;

export type CatalogToolbarBrowseKind =
  (typeof CATALOG_TOOLBAR_BROWSE_KINDS)[number];

const DEFAULT_KIND_OPTIONS = CATALOG_TOOLBAR_BROWSE_KINDS;

export type CatalogSortLabels = Readonly<{
  newest: string;
  highest: string;
  lowest: string;
}>;

type CatalogSortMenuProps = Readonly<{
  sort: CatalogResultSort;
  onSortChange: (value: CatalogResultSort) => void;
  sortAriaLabel: string;
  sortLabels: CatalogSortLabels;
}>;

function CatalogSortMenu({
  sort,
  onSortChange,
  sortAriaLabel,
  sortLabels,
}: CatalogSortMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-9 w-9 shrink-0"
          aria-label={sortAriaLabel}
        >
          <ArrowUpDown className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[11rem]">
        <DropdownMenuRadioGroup
          value={sort}
          onValueChange={(value) => onSortChange(value as CatalogResultSort)}
        >
          <DropdownMenuRadioItem value="newest">
            {sortLabels.newest}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="highest">
            {sortLabels.highest}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="lowest">
            {sortLabels.lowest}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type CatalogBrowseKindToggleProps = Readonly<{
  value: CatalogToolbarBrowseKind;
  onChange: (value: CatalogToolbarBrowseKind) => void;
  labels: Record<CatalogToolbarBrowseKind, string>;
  ariaLabel: string;
  kindOptions: readonly CatalogToolbarBrowseKind[];
  className?: string;
}>;

function CatalogBrowseKindToggle({
  value,
  onChange,
  labels,
  ariaLabel,
  kindOptions,
  className,
}: CatalogBrowseKindToggleProps) {
  const options = useMemo(
    () =>
      kindOptions.map((kind) => ({
        value: kind,
        label: labels[kind],
      })),
    [kindOptions, labels],
  );

  return (
    <SegmentedControl
      value={value}
      onChange={onChange}
      options={options}
      ariaLabel={ariaLabel}
      className={className}
      compact
      stretch
    />
  );
}

export type CatalogSearchToolbarProps = Readonly<{
  inputId: string;
  input: string;
  onInputChange: (value: string) => void;
  searchLabel: string;
  searchPlaceholder: string;
  isLoading?: boolean;
  loadingLabel?: string;

  sort: CatalogResultSort;
  onSortChange: (value: CatalogResultSort) => void;
  sortAriaLabel: string;
  sortLabels: CatalogSortLabels;

  onClearAll: () => void;
  clearAllLabel: string;
  clearShortLabel: string;
  hasActiveSearchOrFilters: boolean;

  showCategoryLocation?: boolean;
  filterFields?: CatalogFilterFieldsProps;
  filtersToggleLabel?: string;
  activeFiltersCountLabel?: string;

  showKindToggle?: boolean;
  kind?: CatalogToolbarBrowseKind;
  onKindChange?: (value: CatalogToolbarBrowseKind) => void;
  kindOptions?: readonly CatalogToolbarBrowseKind[];
  browseKindLabels?: Record<CatalogToolbarBrowseKind, string>;
  browseKindAriaLabel?: string;

  secondaryRow?: ReactNode;
}>;

export function CatalogSearchToolbar({
  inputId,
  input,
  onInputChange,
  searchLabel,
  searchPlaceholder,
  isLoading = false,
  loadingLabel,
  sort,
  onSortChange,
  sortAriaLabel,
  sortLabels,
  onClearAll,
  clearAllLabel,
  clearShortLabel,
  hasActiveSearchOrFilters,
  showCategoryLocation = false,
  filterFields,
  filtersToggleLabel,
  activeFiltersCountLabel,
  showKindToggle = false,
  kind,
  onKindChange,
  kindOptions = DEFAULT_KIND_OPTIONS,
  browseKindLabels,
  browseKindAriaLabel,
  secondaryRow,
}: CatalogSearchToolbarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeFilterCount =
    showCategoryLocation && filterFields
      ? (filterFields.category.length > 0 ? 1 : 0) +
        (filterFields.location.length > 0 ? 1 : 0)
      : 0;

  const hasActiveCategoryLocationFilters = activeFilterCount > 0;
  const showMobileFiltersMenu = showCategoryLocation && filterFields != null;
  const sortInSearchRow = !showCategoryLocation;
  const showDesktopFilterRow =
    showMobileFiltersMenu || (showKindToggle && kind != null && onKindChange != null);

  return (
    <div className="flex w-full min-w-0 flex-col gap-2 rounded-lg border border-border bg-card p-2.5 shadow-xs">
      <div className="flex min-w-0 items-center gap-2">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">{searchLabel}</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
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
            className="h-9 w-full border-0 bg-transparent pl-9 pr-2 shadow-none focus-visible:ring-0"
            autoComplete="off"
          />
        </label>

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
              {...filterFields}
            />
          </div>
        ) : null}

        {sortInSearchRow ? (
          <CatalogSortMenu
            sort={sort}
            onSortChange={onSortChange}
            sortAriaLabel={sortAriaLabel}
            sortLabels={sortLabels}
          />
        ) : (
          <div className="flex shrink-0 items-center gap-2 lg:hidden">
            <CatalogSortMenu
              sort={sort}
              onSortChange={onSortChange}
              sortAriaLabel={sortAriaLabel}
              sortLabels={sortLabels}
            />
            {hasActiveSearchOrFilters ? (
              <CatalogClearButton
                onClick={onClearAll}
                ariaLabel={clearAllLabel}
                label={clearShortLabel}
              />
            ) : null}
          </div>
        )}

        {hasActiveSearchOrFilters && sortInSearchRow ? (
          <CatalogClearButton
            onClick={onClearAll}
            ariaLabel={clearAllLabel}
            label={clearShortLabel}
          />
        ) : null}
      </div>

      {showKindToggle && kind != null && onKindChange != null && browseKindLabels != null ? (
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
        <div className="hidden min-w-0 items-center gap-2 lg:flex">
          {showCategoryLocation && filterFields != null ? (
            <div className="flex shrink-0 items-center gap-1.5">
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
          {!sortInSearchRow ? (
            <CatalogSortMenu
              sort={sort}
              onSortChange={onSortChange}
              sortAriaLabel={sortAriaLabel}
              sortLabels={sortLabels}
            />
          ) : null}
          {hasActiveSearchOrFilters && !sortInSearchRow ? (
            <CatalogClearButton
              onClick={onClearAll}
              ariaLabel={clearAllLabel}
              label={clearShortLabel}
            />
          ) : null}
        </div>
      ) : null}

      {hasActiveCategoryLocationFilters && activeFiltersCountLabel ? (
        <p className="text-xs text-muted-foreground lg:hidden">
          {activeFiltersCountLabel}
        </p>
      ) : null}

      {secondaryRow}
    </div>
  );
}
