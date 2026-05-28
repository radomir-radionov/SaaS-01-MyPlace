"use client";

import { useCallback, useMemo, useState } from "react";
import { Loader2, LocateFixed } from "lucide-react";
import { toast } from "sonner";

import { MultiSearchableSelect } from "@/shared/components/ui/multi-searchable-select";
import { cn } from "@/shared/lib/utils";

type CatalogLocationFilterProps = {
  values: readonly string[];
  onValuesChange: (values: string[]) => void;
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
  values,
  onValuesChange,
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
    for (const entry of values) {
      const trimmed = entry.trim();
      if (trimmed) merged.add(trimmed);
    }
    return [...merged].sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: "base" }),
    );
  }, [locations, values]);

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
          onValuesChange([...new Set([...values, data.locality.trim()])]);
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
    onValuesChange,
    reverseGeocodeFailedMessage,
    values,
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
    <MultiSearchableSelect
      values={values}
      open={open}
      onOpenChange={onOpenChange}
      onValuesChange={onValuesChange}
      options={options}
      disabled={disabled}
      aria-label={ariaLabel}
      placeholder={allLabel}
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
