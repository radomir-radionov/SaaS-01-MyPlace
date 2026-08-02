"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Loader2, LocateFixed, Map as MapIcon } from "lucide-react";
import { toast } from "sonner";

import { MultiSearchableSelect } from "@/shared/components/ui/multi-searchable-select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTitleRow,
} from "@/shared/components/ui/dialog";
import {
  popupDialogBodyClass,
  popupDialogContentClass,
  popupDialogHeaderClass,
} from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

const BusinessAddressMapLeaflet = dynamic(
  () =>
    import("@/domains/business/components/business-address-map-leaflet").then(
      (mod) => mod.BusinessAddressMapLeaflet,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        className="h-[min(60vh,34rem)] min-h-[18rem] animate-pulse rounded-lg bg-muted"
        aria-hidden
      />
    ),
  },
);

const LOCATION_CLICK_COUNT_STORAGE_KEY = "myplace-catalog-location-click-counts";
const MAX_TOP_CLICKED_LOCATIONS = 3;

type MapCenter = Readonly<{ lat: number; lon: number }>;
type MapBusiness = Readonly<{
  id: number;
  slug: string;
  name: string;
  address: string;
}>;
type MapBusinessMarker = Readonly<{
  id: number;
  name: string;
  lat: number;
  lon: number;
}>;
type ReverseGeocodeResponse = Readonly<{
  locality?: string;
  formattedAddress?: string;
}>;

function resolveLocationLabel(data: ReverseGeocodeResponse): string | null {
  const formatted = data.formattedAddress?.trim();
  if (formatted) {
    // Keep address specific, but avoid very long full-country strings.
    const parts = formatted
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length >= 2) return `${parts[0]}, ${parts[1]}`;
    if (parts.length === 1) return parts[0];
  }

  const locality = data.locality?.trim();
  return locality || null;
}

function readLocationClickCountsFromStorage(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LOCATION_CLICK_COUNT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};

    const next: Record<string, number> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof key !== "string") continue;
      if (typeof value !== "number") continue;
      if (!Number.isFinite(value) || value <= 0) continue;
      const trimmed = key.trim();
      if (!trimmed) continue;
      next[trimmed] = value;
    }
    return next;
  } catch {
    return {};
  }
}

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
  pickOnMapLabel: string;
  mapDialogTitle: string;
  mapDialogHint: string;
  mapDialogWarning: string;
  mapBusinesses?: readonly MapBusiness[];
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
  pickOnMapLabel,
  mapDialogTitle,
  mapDialogHint,
  mapDialogWarning,
  mapBusinesses = [],
  className,
  open,
  onOpenChange,
}: CatalogLocationFilterProps) {
  const [locating, setLocating] = useState(false);
  const [internalSelectOpen, setInternalSelectOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [mapCenter, setMapCenter] = useState<MapCenter | null>(null);
  const [resolvingMapPick, setResolvingMapPick] = useState(false);
  const [resolvingMapBusinesses, setResolvingMapBusinesses] = useState(false);
  const [mapBusinessMarkers, setMapBusinessMarkers] = useState<MapBusinessMarker[]>([]);
  const [currentLocationValue, setCurrentLocationValue] = useState<string | null>(
    null,
  );
  const [locationClickCounts, setLocationClickCounts] = useState<
    Record<string, number>
  >(() => readLocationClickCountsFromStorage());
  const currentLocationRequestRef = useRef(0);
  const geocodeCacheRef = useRef(new Map<string, MapCenter | null>());
  const selectOpen = open ?? internalSelectOpen;

  const handleSelectOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (open === undefined) {
        setInternalSelectOpen(nextOpen);
      }
      onOpenChange?.(nextOpen);
    },
    [onOpenChange, open],
  );

  const persistLocationClickCounts = useCallback((counts: Record<string, number>) => {
    try {
      window.localStorage.setItem(
        LOCATION_CLICK_COUNT_STORAGE_KEY,
        JSON.stringify(counts),
      );
    } catch {
      // ignore localStorage write failures
    }
  }, []);

  const topClickedLocations = useMemo(() => {
    const merged = new Set(locations);
    for (const entry of values) {
      const trimmed = entry.trim();
      if (trimmed) merged.add(trimmed);
    }

    return Object.entries(locationClickCounts)
      .filter(([location]) => merged.has(location))
      .sort((a, b) => {
        const countDiff = b[1] - a[1];
        if (countDiff !== 0) return countDiff;
        return a[0].localeCompare(b[0], undefined, { sensitivity: "base" });
      })
      .slice(0, MAX_TOP_CLICKED_LOCATIONS)
      .map(([location]) => location);
  }, [locationClickCounts, locations, values]);

  const options = useMemo(() => {
    const merged = new Set(locations);
    const selectedValues = new Set<string>();
    for (const entry of values) {
      const trimmed = entry.trim();
      if (!trimmed) continue;
      merged.add(trimmed);
      selectedValues.add(trimmed);
    }

    const sorted = [...merged].sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: "base" }),
    );
    const popularPinned = popularLocations
      .slice(0, MAX_TOP_CLICKED_LOCATIONS)
      .filter((location) => merged.has(location));
    const popularSet = new Set(popularPinned);
    const topClickedPinned = topClickedLocations.filter(
      (location) => !popularSet.has(location),
    );
    const pinnedSet = new Set([...popularPinned, ...topClickedPinned]);

    const selected = sorted.filter(
      (location) => selectedValues.has(location) && !pinnedSet.has(location),
    );
    const rest = sorted.filter(
      (location) => !selectedValues.has(location) && !pinnedSet.has(location),
    );

    return [...popularPinned, ...topClickedPinned, ...selected, ...rest];
  }, [locations, popularLocations, topClickedLocations, values]);

  const suggestedOptions = useMemo(() => {
    const selected = values
      .map((value) => value.trim())
      .filter((value) => value.length > 0);
    // Prefer catalog popular cities by default; fall back to local click history.
    const baseline =
      popularLocations.length > 0
        ? popularLocations.slice(0, MAX_TOP_CLICKED_LOCATIONS)
        : topClickedLocations;

    const merged = [...selected, ...baseline];
    const deduped: string[] = [];
    const seen = new Set<string>();
    for (const option of merged) {
      if (seen.has(option)) continue;
      seen.add(option);
      deduped.push(option);
    }
    return deduped;
  }, [popularLocations, topClickedLocations, values]);

  useEffect(() => {
    const normalized = values
      .map((value) => value.trim())
      .filter((value) => value.length > 0);
    if (normalized.length <= 1) return;

    // Enforce single-select shape even if historical multi values are loaded.
    const keep = normalized.at(-1);
    if (!keep) return;
    onValuesChange([keep]);
  }, [onValuesChange, values]);

  const handleValuesChange = useCallback(
    (nextValues: string[]) => {
      const normalizedNextValues = nextValues
        .map((value) => value.trim())
        .filter((value) => value.length > 0);
      const currentNormalizedValues = values
        .map((value) => value.trim())
        .filter((value) => value.length > 0);
      const currentSet = new Set(currentNormalizedValues);
      const addedValues = normalizedNextValues.filter((value) => !currentSet.has(value));

      // Keep single location: newest added value wins. If none added,
      // keep the latest remaining value after deselection.
      const nextSingleValue =
        normalizedNextValues.length === 0
          ? null
          : (addedValues.at(-1) ?? normalizedNextValues.at(-1) ?? null);
      const finalValues = nextSingleValue ? [nextSingleValue] : [];

      if (nextSingleValue && !currentSet.has(nextSingleValue)) {
        setLocationClickCounts((current) => {
          const next = { ...current };
          next[nextSingleValue] = (next[nextSingleValue] ?? 0) + 1;
          persistLocationClickCounts(next);
          return next;
        });
      }

      if (
        currentLocationValue &&
        (finalValues.length === 0 || finalValues[0] !== currentLocationValue)
      ) {
        setCurrentLocationValue(null);
      }

      onValuesChange(finalValues);
    },
    [currentLocationValue, onValuesChange, persistLocationClickCounts, values],
  );

  useEffect(() => {
    if (!mapOpen) return;
    if (mapCenter != null) return;

    const controller = new AbortController();
    let cancelled = false;

    const resolveBrowserLocation = () =>
      new Promise<MapCenter | null>((resolve) => {
        if (!navigator.geolocation) {
          resolve(null);
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (position) => {
            resolve({
              lat: position.coords.latitude,
              lon: position.coords.longitude,
            });
          },
          () => resolve(null),
          { enableHighAccuracy: false, timeout: 10_000, maximumAge: 120_000 },
        );
      });

    void (async () => {
      const browserLocation = await resolveBrowserLocation();
      if (cancelled) return;
      if (browserLocation) {
        setMapCenter(browserLocation);
        return;
      }

      const seedLocation =
        values[0]?.trim() || popularLocations[0]?.trim() || locations[0]?.trim();

      if (!seedLocation || seedLocation.length < 3) return;

      try {
        const response = await fetch(
          `/api/maps/geocode?address=${encodeURIComponent(seedLocation)}`,
          { signal: controller.signal },
        );
        if (!response.ok) return;
        const data = (await response.json()) as MapCenter;
        if (!Number.isFinite(data.lat) || !Number.isFinite(data.lon)) return;
        if (cancelled) return;
        setMapCenter({ lat: data.lat, lon: data.lon });
      } catch {
        // keep default map center when geocoding fails
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [locations, mapCenter, mapOpen, popularLocations, values]);

  useEffect(() => {
    if (!mapOpen) return;
    if (mapBusinesses.length === 0) return;

    let cancelled = false;
    const controller = new AbortController();
    const candidateBusinesses = mapBusinesses.filter(
      (business) => business.address.trim().length >= 3,
    );

    const uniqueAddresses = [
      ...new Set(candidateBusinesses.map((business) => business.address.trim())),
    ];
    const unresolvedAddresses = uniqueAddresses.filter(
      (address) => !geocodeCacheRef.current.has(address),
    );

    const buildMarkers = () =>
      candidateBusinesses
        .map((business) => {
          const center = geocodeCacheRef.current.get(business.address.trim());
          if (!center) return null;
          return {
            id: business.id,
            name: business.name,
            lat: center.lat,
            lon: center.lon,
          } satisfies MapBusinessMarker;
        })
        .filter((marker): marker is MapBusinessMarker => marker != null);

    void (async () => {
      if (unresolvedAddresses.length > 0) {
        setResolvingMapBusinesses(true);
        await Promise.all(
          unresolvedAddresses.map(async (address) => {
            try {
              const response = await fetch(
                `/api/maps/geocode?address=${encodeURIComponent(address)}`,
                { signal: controller.signal },
              );
              if (!response.ok) {
                geocodeCacheRef.current.set(address, null);
                return;
              }
              const data = (await response.json()) as MapCenter;
              if (!Number.isFinite(data.lat) || !Number.isFinite(data.lon)) {
                geocodeCacheRef.current.set(address, null);
                return;
              }
              geocodeCacheRef.current.set(address, { lat: data.lat, lon: data.lon });
            } catch {
              geocodeCacheRef.current.set(address, null);
            }
          }),
        );
      }

      if (cancelled) return;
      setMapBusinessMarkers(buildMarkers());
      setResolvingMapBusinesses(false);
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [mapBusinesses, mapOpen]);

  const isCurrentLocationActive = Boolean(
    currentLocationValue && values.includes(currentLocationValue),
  );

  const useCurrentLocation = useCallback(() => {
    if (isCurrentLocationActive && currentLocationValue) {
      onValuesChange([]);
      setCurrentLocationValue(null);
      return;
    }

    if (!navigator.geolocation) {
      toast.error(geolocationFailedMessage);
      return;
    }

    setLocating(true);
    const requestId = currentLocationRequestRef.current + 1;
    currentLocationRequestRef.current = requestId;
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
          const data = (await response.json()) as ReverseGeocodeResponse;
          const locationLabel = resolveLocationLabel(data);
          if (!locationLabel) {
            toast.error(reverseGeocodeFailedMessage);
            return;
          }
          if (currentLocationRequestRef.current !== requestId) return;
          onValuesChange([locationLabel]);
          setCurrentLocationValue(locationLabel);
        } catch {
          toast.error(reverseGeocodeFailedMessage);
        } finally {
          if (currentLocationRequestRef.current === requestId) {
            setLocating(false);
          }
        }
      },
      (error) => {
        if (currentLocationRequestRef.current === requestId) {
          setLocating(false);
        }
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
    currentLocationValue,
    isCurrentLocationActive,
    onValuesChange,
    reverseGeocodeFailedMessage,
  ]);

  const handleMapPick = useCallback(
    async (center: MapCenter) => {
      setMapCenter(center);
      setResolvingMapPick(true);
      try {
        const params = new URLSearchParams({
          lat: String(center.lat),
          lon: String(center.lon),
        });
        const response = await fetch(
          `/api/maps/reverse-geocode?${params.toString()}`,
        );
        if (!response.ok) {
          toast.error(reverseGeocodeFailedMessage);
          return;
        }
        const data = (await response.json()) as ReverseGeocodeResponse;
        const locationLabel = resolveLocationLabel(data);
        if (!locationLabel) {
          toast.error(reverseGeocodeFailedMessage);
          return;
        }
        setCurrentLocationValue(null);
        onValuesChange([locationLabel]);
        setMapOpen(false);
      } catch {
        toast.error(reverseGeocodeFailedMessage);
      } finally {
        setResolvingMapPick(false);
      }
    },
    [onValuesChange, reverseGeocodeFailedMessage],
  );

  return (
    <>
      <MultiSearchableSelect
        values={values}
        open={selectOpen}
        onOpenChange={handleSelectOpenChange}
        onValuesChange={handleValuesChange}
        options={options}
        disabled={disabled}
        aria-label={ariaLabel}
        placeholder={allLabel}
        suggestedOptions={suggestedOptions}
        allowCustomValue
        listMinWidth={240}
        listAlign="end"
        leadingAction={{
          label: pickOnMapLabel,
          icon: MapIcon,
          onClick: () => {
            handleSelectOpenChange(false);
            setMapOpen(true);
          },
          disabled,
        }}
        trailingAction={{
          label: useCurrentLocationLabel,
          className: isCurrentLocationActive
            ? "brand-cta-gradient"
            : undefined,
          iconNode: locating ? (
            <Loader2
              className={cn(
                "size-4 animate-spin",
                isCurrentLocationActive ? "text-white opacity-100" : "opacity-80",
              )}
              aria-hidden
            />
          ) : (
            <LocateFixed
              className={cn(
                "size-4",
                isCurrentLocationActive ? "text-white opacity-100" : "opacity-80",
              )}
              aria-hidden
            />
          ),
          onClick: useCurrentLocation,
          disabled: disabled || locating,
        }}
        triggerFitContent
        className={cn("w-full min-w-0 bg-background sm:w-[17.375rem]", className)}
      />

      <Dialog open={mapOpen} onOpenChange={setMapOpen}>
        <DialogContent
          className={cn(
            "w-[min(calc(100vw-1.5rem),70rem)] max-w-[70rem] rounded-xl",
            popupDialogContentClass,
          )}
          data-catalog-filter-floating=""
        >
          <DialogHeader className={popupDialogHeaderClass}>
            <DialogTitleRow>
              <DialogTitle>{mapDialogTitle}</DialogTitle>
            </DialogTitleRow>
          </DialogHeader>

          <div className={popupDialogBodyClass}>
            <div className="grid gap-3 pb-4">
            <p className="text-sm leading-relaxed text-muted-foreground">{mapDialogHint}</p>
            <div className="relative h-[min(60vh,34rem)] min-h-[16rem] overflow-hidden rounded-lg border border-border bg-muted sm:min-h-[18rem]">
              <BusinessAddressMapLeaflet
                center={mapCenter}
                markers={mapOpen && mapBusinesses.length > 0 ? mapBusinessMarkers : []}
                className="h-full w-full"
                onPick={(center) => void handleMapPick(center)}
              />
              {resolvingMapPick ||
              (mapOpen && mapBusinesses.length > 0 && resolvingMapBusinesses) ? (
                <div className="absolute inset-x-3 top-3 inline-flex items-center gap-2 rounded-md border border-border bg-background/90 px-3 py-1.5 text-xs text-muted-foreground shadow-sm backdrop-blur">
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                </div>
              ) : null}
              <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[1000] inline-flex items-start gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs leading-snug text-amber-900 shadow-sm sm:left-3 sm:right-auto sm:max-w-[30rem]">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <span>{mapDialogWarning}</span>
              </div>
            </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
