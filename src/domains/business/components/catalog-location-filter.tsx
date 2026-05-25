"use client";

import { useCallback, useMemo, useState } from "react";
import { Loader2, LocateFixed } from "lucide-react";
import { toast } from "sonner";

import { SearchableSelect } from "@/shared/components/ui/searchable-select";
import { cn } from "@/shared/lib/utils";

export const CATALOG_LOCATION_ALL = "__all__";

type CatalogLocationFilterProps = {
  value: string;
  onValueChange: (value: string) => void;
  locations: string[];
  popularLocations: string[];
  disabled?: boolean;
  "aria-label": string;
  allLabel: string;
  useCurrentLocationLabel: string;
  geolocationDeniedMessage: string;
  geolocationFailedMessage: string;
  reverseGeocodeFailedMessage: string;
  className?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function CatalogLocationFilter({
  value,
  onValueChange,
  locations,
  popularLocations,
  disabled = false,
  "aria-label": ariaLabel,
  allLabel,
  useCurrentLocationLabel,
  geolocationDeniedMessage,
  geolocationFailedMessage,
  reverseGeocodeFailedMessage,
  className,
  open,
  onOpenChange,
}: CatalogLocationFilterProps) {
  const [locating, setLocating] = useState(false);

  const options = useMemo(() => {
    const merged = new Set(locations);
    if (value !== CATALOG_LOCATION_ALL) {
      const trimmed = value.trim();
      if (trimmed) merged.add(trimmed);
    }
    return [...merged].sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: "base" }),
    );
  }, [locations, value]);

  const suggestedOptions = useMemo(
    () => popularLocations.slice(0, 3),
    [popularLocations],
  );

  const useCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      toast.error(geolocationFailedMessage);
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const params = new URLSearchParams({
            lat: String(position.coords.latitude),
            lon: String(position.coords.longitude),
          });
          const response = await fetch(
            `/api/maps/reverse-geocode?${params.toString()}`,
          );
          if (!response.ok) {
            toast.error(reverseGeocodeFailedMessage);
            return;
          }
          const data = (await response.json()) as { locality?: string };
          if (!data.locality?.trim()) {
            toast.error(reverseGeocodeFailedMessage);
            return;
          }
          onValueChange(data.locality.trim());
        } catch {
          toast.error(reverseGeocodeFailedMessage);
        } finally {
          setLocating(false);
        }
      },
      (error) => {
        setLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          toast.error(geolocationDeniedMessage);
          return;
        }
        toast.error(geolocationFailedMessage);
      },
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 60_000 },
    );
  }, [
    geolocationDeniedMessage,
    geolocationFailedMessage,
    onValueChange,
    reverseGeocodeFailedMessage,
  ]);

  const listFooter = (
    <button
      type="button"
      className="flex w-full items-center gap-2 whitespace-nowrap rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-neutral-100 hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
      disabled={locating || disabled}
      onClick={useCurrentLocation}
    >
      {locating ? (
        <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />
      ) : (
        <LocateFixed className="size-4 shrink-0" aria-hidden />
      )}
      {useCurrentLocationLabel}
    </button>
  );

  return (
    <SearchableSelect
      value={value}
      open={open}
      onOpenChange={onOpenChange}
      onValueChange={onValueChange}
      options={options}
      disabled={disabled}
      aria-label={ariaLabel}
      placeholder={allLabel}
      allValue={CATALOG_LOCATION_ALL}
      allLabel={allLabel}
      suggestedOptions={suggestedOptions}
      allowCustomValue
      listFooter={listFooter}
      listMinWidth={240}
      listAlign="end"
      triggerFitContent
      className={cn("bg-background", className)}
    />
  );
}
