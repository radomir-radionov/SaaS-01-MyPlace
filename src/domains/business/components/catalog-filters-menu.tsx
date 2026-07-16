"use client";

import { useId, useMemo } from "react";
import { SlidersHorizontal } from "lucide-react";

import {
  BUSINESS_CATEGORY_OTHER,
  orderBusinessCategoriesForSelect,
} from "@/domains/business/business-categories";
import {
  getBusinessCategoryIcon,
  getBusinessCategoryIconClassName,
} from "@/domains/business/business-category-icons";
import type { CatalogResultSort } from "@/domains/business/components/catalog-search-toolbar";
import {
  CatalogBrowseKindToggle,
  type CatalogToolbarBrowseKind,
} from "@/domains/business/components/catalog-browse-kind-toggle";
import { CatalogLocationFilter } from "@/domains/business/components/catalog-location-filter";
import { CatalogPriceRangeInput } from "@/domains/business/components/catalog-price-range-input";
import { useBusinessCategoryLabelResolver } from "@/domains/business/hooks/use-business-category-label";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { MultiSearchableSelect } from "@/shared/components/ui/multi-searchable-select";
import {
  searchableSelectFooterActionClass,
} from "@/shared/components/ui/searchable-select";
import { cn } from "@/shared/lib/utils";

const FILTER_FLOATING_ATTR = "data-catalog-filter-floating";

export function isCatalogFilterFloatingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest(`[${FILTER_FLOATING_ATTR}]`));
}

function preventMenuCloseOnFilterFloating(
  event: { target: EventTarget | null; preventDefault: () => void },
) {
  if (isCatalogFilterFloatingTarget(event.target)) {
    event.preventDefault();
  }
}

export type CatalogFilterFieldsProps = Readonly<{
  category: string[];
  location: string[];
  onCategoryChange: (values: string[]) => void;
  onLocationChange: (values: string[]) => void;
  categories: string[];
  locations: string[];
  popularLocations: string[];
  facetsLoading: boolean;
  categoryLabel: string;
  categoryAllLabel: string;
  categoryEmptyLabel: string;
  categoryOtherLabel: string;
  categoryNotListedLabel: string;
  locationLabel: string;
  locationAllLabel: string;
  useCurrentLocationLabel: string;
  geolocationDeniedMessage: string;
  geolocationFailedMessage: string;
  reverseGeocodeFailedMessage: string;
  pickOnMapLabel: string;
  mapDialogTitle: string;
  mapDialogHint: string;
  mapDialogWarning: string;
  mapBusinesses?: ReadonlyArray<{
    id: number;
    slug: string;
    name: string;
    address: string;
  }>;
  layout?: "menu" | "inline";
}>;

/** Category + location multi-select controls (inline toolbar or inside filters menu). */
export function CatalogFilterFields({
  category,
  location,
  onCategoryChange,
  onLocationChange,
  categories,
  locations,
  popularLocations,
  facetsLoading,
  categoryLabel,
  categoryAllLabel,
  categoryEmptyLabel,
  categoryOtherLabel,
  categoryNotListedLabel,
  locationLabel,
  locationAllLabel,
  useCurrentLocationLabel,
  geolocationDeniedMessage,
  geolocationFailedMessage,
  reverseGeocodeFailedMessage,
  pickOnMapLabel,
  mapDialogTitle,
  mapDialogHint,
  mapDialogWarning,
  mapBusinesses,
  layout = "menu",
}: CatalogFilterFieldsProps) {
  const categoryInputId = useId();
  const inline = layout === "inline";
  const getCategoryLabel = useBusinessCategoryLabelResolver();

  const categoryOptions = useMemo(
    () =>
      orderBusinessCategoriesForSelect(
        categories.filter((entry) => entry !== BUSINESS_CATEGORY_OTHER),
      ),
    [categories],
  );

  const categoryPinnedOptions = useMemo(
    () =>
      categories.includes(BUSINESS_CATEGORY_OTHER)
        ? [{ value: BUSINESS_CATEGORY_OTHER, label: categoryOtherLabel }]
        : [],
    [categories, categoryOtherLabel],
  );

  return (
    <>
      <div
        className={cn(
          inline ? "shrink-0" : "space-y-1.5",
        )}
      >
        {!inline ? (
          <p className="text-xs font-medium text-muted-foreground">
            {categoryLabel}
          </p>
        ) : null}
        <MultiSearchableSelect
          id={categoryInputId}
          values={category}
          onValuesChange={onCategoryChange}
          options={categoryOptions}
          pinnedOptions={categoryPinnedOptions}
          disabled={facetsLoading}
          aria-label={categoryLabel}
          placeholder={categoryAllLabel}
          emptyMessage={categoryEmptyLabel}
          getOptionIcon={(value) => getBusinessCategoryIcon(value)}
          getOptionIconClassName={(value) =>
            getBusinessCategoryIconClassName(value)
          }
          getOptionLabel={getCategoryLabel}
          triggerFitContent={inline}
          listMinWidth={280}
          className={cn(inline ? "bg-background" : "w-full bg-background")}
          listFooter={
            <button
              type="button"
              className={searchableSelectFooterActionClass}
              onClick={() => {
                const categoryField = document.getElementById(
                  categoryInputId,
                ) as HTMLInputElement | null;
                categoryField?.focus();
              }}
            >
              {categoryNotListedLabel}
            </button>
          }
        />
      </div>

      <div
        className={cn(
          inline ? "shrink-0" : "space-y-1.5",
        )}
      >
        {!inline ? (
          <p className="text-xs font-medium text-muted-foreground">
            {locationLabel}
          </p>
        ) : null}
        <CatalogLocationFilter
          values={location}
          onValuesChange={onLocationChange}
          locations={locations}
          popularLocations={popularLocations}
          disabled={facetsLoading}
          aria-label={locationLabel}
          allLabel={locationAllLabel}
          useCurrentLocationLabel={useCurrentLocationLabel}
          geolocationDeniedMessage={geolocationDeniedMessage}
          geolocationFailedMessage={geolocationFailedMessage}
          reverseGeocodeFailedMessage={reverseGeocodeFailedMessage}
          pickOnMapLabel={pickOnMapLabel}
          mapDialogTitle={mapDialogTitle}
          mapDialogHint={mapDialogHint}
          mapDialogWarning={mapDialogWarning}
          mapBusinesses={mapBusinesses}
          className={cn(inline ? "bg-background" : "w-full")}
        />
      </div>
    </>
  );
}

type CatalogFiltersMenuProps = Partial<CatalogFilterFieldsProps> &
  Readonly<{
    open: boolean;
    onOpenChange: (open: boolean) => void;
    toggleLabel: string;
    activeFilterCount: number;
    contentAlign?: "start" | "center" | "end";
    className?: string;
    iconOnly?: boolean;
    kind?: CatalogToolbarBrowseKind;
    onKindChange?: (value: CatalogToolbarBrowseKind) => void;
    browseKindLabels?: Record<CatalogToolbarBrowseKind, string>;
    browseKindAriaLabel?: string;
    kindOptions?: readonly CatalogToolbarBrowseKind[];
    sort?: CatalogResultSort;
    onSortChange?: (value: CatalogResultSort) => void;
    sortAriaLabel?: string;
    sortLabels?: Readonly<{
      newest: string;
      highest: string;
      lowest: string;
    }>;
    priceRangeInput?: string;
    onPriceRangeInputChange?: (value: string) => void;
    priceRangeLabel?: string;
    priceRangePlaceholder?: string;
  }>;

/** Mobile filters: opens category/location controls in a dropdown menu. */
export function CatalogFiltersMenu({
  open,
  onOpenChange,
  toggleLabel,
  activeFilterCount,
  contentAlign = "start",
  className,
  iconOnly = false,
  kind,
  onKindChange,
  browseKindLabels,
  browseKindAriaLabel,
  kindOptions,
  sort,
  onSortChange,
  sortAriaLabel,
  sortLabels,
  priceRangeInput,
  onPriceRangeInputChange,
  priceRangeLabel,
  priceRangePlaceholder,
  ...fields
}: CatalogFiltersMenuProps) {
  const showKindToggle =
    kind != null &&
    onKindChange != null &&
    browseKindLabels != null &&
    browseKindAriaLabel != null;
  const showSortMenu =
    sort != null &&
    onSortChange != null &&
    sortAriaLabel != null &&
    sortLabels != null;
  const showPriceRange =
    priceRangeLabel != null &&
    priceRangePlaceholder != null &&
    priceRangeInput != null &&
    onPriceRangeInputChange != null;
  const priceRangeInputId = useId();
  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange} modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={cn(
            "relative shrink-0 gap-1.5 border-border bg-background shadow-xs",
            iconOnly ? "size-8 px-0" : "h-9 max-[439px]:w-9 max-[439px]:px-0",
            className,
          )}
          aria-label={toggleLabel}
          aria-expanded={open}
        >
          <SlidersHorizontal className="size-4 shrink-0" aria-hidden />
          {iconOnly ? null : (
            <span className="max-[439px]:hidden">{toggleLabel}</span>
          )}
          {activeFilterCount > 0 ? (
            <span
              aria-hidden
              className={cn(
                "absolute right-0 top-0 flex size-4 min-w-4 -translate-y-1/2 translate-x-1/2 items-center justify-center rounded-full bg-primary text-[10px] font-semibold leading-none text-primary-foreground",
                iconOnly ? "" : "hidden max-[439px]:flex",
              )}
            >
              {activeFilterCount}
            </span>
          ) : null}
          {activeFilterCount > 0 && !iconOnly ? (
            <span className="rounded-full bg-primary px-1.5 py-0.5 text-xs font-semibold tabular-nums leading-none text-primary-foreground max-[439px]:hidden">
              {activeFilterCount}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={contentAlign}
        sideOffset={8}
        className="z-[120] w-[min(calc(100vw-1.5rem),20rem)] space-y-3 border p-3 shadow-lg"
        onCloseAutoFocus={(event) => event.preventDefault()}
        onPointerDownOutside={preventMenuCloseOnFilterFloating}
        onInteractOutside={preventMenuCloseOnFilterFloating}
        onFocusOutside={preventMenuCloseOnFilterFloating}
      >
        {showSortMenu ? (
          <div className="space-y-2 border-b border-border/60 pb-3">
            <p className="text-xs font-medium text-muted-foreground">
              {sortAriaLabel}
            </p>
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
          </div>
        ) : null}
        {showKindToggle ? (
          <div className="space-y-2 border-b border-border/60 pb-3">
            <p className="text-xs font-medium text-muted-foreground">
              {browseKindAriaLabel}
            </p>
            <CatalogBrowseKindToggle
              value={kind}
              onChange={onKindChange}
              labels={browseKindLabels}
              ariaLabel={browseKindAriaLabel}
              kindOptions={kindOptions ?? ["businesses", "services", "products"]}
              className="w-full"
            />
          </div>
        ) : null}
        {showPriceRange ? (
          <div className="space-y-0">
            <CatalogPriceRangeInput
              id={priceRangeInputId}
              variant="menu"
              label={priceRangeLabel}
              placeholder={priceRangePlaceholder}
              value={priceRangeInput}
              onChange={onPriceRangeInputChange}
            />
          </div>
        ) : null}
        {fields.categories != null && fields.locations != null ? (
          <CatalogFilterFields
            {...(fields as CatalogFilterFieldsProps)}
            layout="menu"
          />
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { FILTER_FLOATING_ATTR };
