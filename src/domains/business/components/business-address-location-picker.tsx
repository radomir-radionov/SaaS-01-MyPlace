"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, Loader2, LocateFixed, MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import {
  buildYandexMapsPlaceUrl,
  buildYandexMapsSearchUrl,
} from "@/domains/business/lib/map-external-links";
import {
  DEFAULT_MAP_CENTER,
  type MapCenter,
} from "@/domains/business/lib/map-embed";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { cn } from "@/shared/lib/utils";

const BusinessAddressMapLeaflet = dynamic(
  () =>
    import("@/domains/business/components/business-address-map-leaflet").then(
      (mod) => mod.BusinessAddressMapLeaflet,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-52 animate-pulse rounded-lg bg-muted" aria-hidden />
    ),
  },
);

type ReverseGeocodeResponse = {
  locality?: string;
  formattedAddress?: string;
};

type GeocodeResponse = MapCenter;

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

async function fetchMapCenterForAddress(
  address: string,
  signal: AbortSignal,
): Promise<MapCenter | null> {
  const query = address.trim();
  if (query.length < 3) return null;

  try {
    const response = await fetch(
      `/api/maps/geocode?address=${encodeURIComponent(query)}`,
      { signal },
    );
    if (!response.ok) return null;

    const data = (await response.json()) as GeocodeResponse;
    if (!Number.isFinite(data.lat) || !Number.isFinite(data.lon)) return null;
    return { lat: data.lat, lon: data.lon };
  } catch (error) {
    if (isAbortError(error) || signal.aborted) return null;
    throw error;
  }
}

async function fetchAddressForCenter(
  center: MapCenter,
): Promise<string | null> {
  const params = new URLSearchParams({
    lat: String(center.lat),
    lon: String(center.lon),
  });
  const response = await fetch(`/api/maps/reverse-geocode?${params.toString()}`);
  if (!response.ok) return null;

  const data = (await response.json()) as ReverseGeocodeResponse;
  return data.formattedAddress?.trim() || data.locality?.trim() || null;
}

function mapCenterFromProps(
  mapLatitude: number | null,
  mapLongitude: number | null,
): MapCenter | null {
  if (mapLatitude == null || mapLongitude == null) return null;
  return { lat: mapLatitude, lon: mapLongitude };
}

export type BusinessAddressLocationPickerProps = Readonly<{
  value: string;
  onChange: (address: string) => void;
  mapLatitude?: number | null;
  mapLongitude?: number | null;
  onMapCenterChange?: (center: MapCenter | null) => void;
  disabled?: boolean;
  id?: string;
}>;

export function BusinessAddressLocationPicker({
  value,
  onChange,
  mapLatitude = null,
  mapLongitude = null,
  onMapCenterChange,
  disabled = false,
  id,
}: BusinessAddressLocationPickerProps) {
  const t = useTranslations("dashboard.pages.workspace");
  const [mapCenter, setMapCenter] = useState<MapCenter | null>(() =>
    mapCenterFromProps(mapLatitude, mapLongitude),
  );
  const [geocoding, setGeocoding] = useState(false);
  const [locating, setLocating] = useState(false);
  const skipAddressGeocodeRef = useRef(false);
  const mapPickRequestRef = useRef(0);
  const mapPickTimerRef = useRef<number | null>(null);
  const addressGeocodeRequestRef = useRef(0);
  const onMapCenterChangeRef = useRef(onMapCenterChange);

  useEffect(() => {
    onMapCenterChangeRef.current = onMapCenterChange;
  }, [onMapCenterChange]);

  const applyMapCenter = useCallback((center: MapCenter | null) => {
    setMapCenter(center);
    onMapCenterChangeRef.current?.(center);
  }, []);

  const syncMapToAddress = useCallback(
    async (address: string, signal: AbortSignal, requestId: number) => {
      const query = address.trim();
      if (query.length < 3) {
        applyMapCenter(null);
        if (addressGeocodeRequestRef.current === requestId) {
          setGeocoding(false);
        }
        return;
      }

      setGeocoding(true);
      try {
        const center = await fetchMapCenterForAddress(query, signal);
        if (signal.aborted || addressGeocodeRequestRef.current !== requestId) {
          return;
        }
        applyMapCenter(center);
      } catch (error) {
        if (!isAbortError(error) && !signal.aborted) {
          throw error;
        }
      } finally {
        if (addressGeocodeRequestRef.current === requestId) {
          setGeocoding(false);
        }
      }
    },
    [applyMapCenter],
  );

  useEffect(() => {
    if (skipAddressGeocodeRef.current) {
      skipAddressGeocodeRef.current = false;
      return;
    }

    const controller = new AbortController();
    const requestId = addressGeocodeRequestRef.current + 1;
    addressGeocodeRequestRef.current = requestId;
    const timer = window.setTimeout(() => {
      void syncMapToAddress(value, controller.signal, requestId);
    }, 800);

    return () => {
      window.clearTimeout(timer);
      controller.abort("address-geocode-superseded");
    };
  }, [syncMapToAddress, value]);

  useEffect(
    () => () => {
      if (mapPickTimerRef.current) {
        window.clearTimeout(mapPickTimerRef.current);
      }
    },
    [],
  );

  const resolveAddressForMapCenter = useCallback(
    async (center: MapCenter, requestId: number) => {
      setGeocoding(true);
      try {
        const formatted = await fetchAddressForCenter(center);
        if (mapPickRequestRef.current !== requestId) return;
        if (!formatted) {
          toast.error(t("addressReverseGeocodeFailed"));
          return;
        }
        skipAddressGeocodeRef.current = true;
        onChange(formatted);
      } finally {
        if (mapPickRequestRef.current === requestId) {
          setGeocoding(false);
        }
      }
    },
    [onChange, t],
  );

  const handleMapPick = useCallback(
    (center: MapCenter) => {
      applyMapCenter(center);
      if (mapPickTimerRef.current) {
        window.clearTimeout(mapPickTimerRef.current);
      }
      mapPickTimerRef.current = window.setTimeout(() => {
        const requestId = mapPickRequestRef.current + 1;
        mapPickRequestRef.current = requestId;
        void resolveAddressForMapCenter(center, requestId);
      }, 600);
    },
    [applyMapCenter, resolveAddressForMapCenter],
  );

  const applyMapPick = useCallback(
    async (center: MapCenter) => {
      if (mapPickTimerRef.current) {
        window.clearTimeout(mapPickTimerRef.current);
        mapPickTimerRef.current = null;
      }
      applyMapCenter(center);
      const requestId = mapPickRequestRef.current + 1;
      mapPickRequestRef.current = requestId;
      await resolveAddressForMapCenter(center, requestId);
    },
    [applyMapCenter, resolveAddressForMapCenter],
  );

  const useCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      toast.error(t("addressGeolocationFailed"));
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        void applyMapPick({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        }).finally(() => setLocating(false));
      },
      (error) => {
        setLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          toast.error(t("addressGeolocationDenied"));
          return;
        }
        toast.error(t("addressGeolocationFailed"));
      },
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 60_000 },
    );
  }, [applyMapPick, t]);

  const externalQuery = value.trim();
  const yandexMapsHref = externalQuery
    ? buildYandexMapsSearchUrl(externalQuery)
    : mapCenter
      ? buildYandexMapsPlaceUrl(mapCenter)
      : buildYandexMapsPlaceUrl(DEFAULT_MAP_CENTER);

  return (
    <div className="grid gap-2">
      <div className="relative">
        <MapPin
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          id={id}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="pl-9"
          placeholder={t("addressPlaceholder")}
        />
        {geocoding ? (
          <Loader2
            className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
            aria-hidden
          />
        ) : null}
      </div>

      <p className="text-xs text-muted-foreground">{t("addressMapHint")}</p>
      <p className="text-xs text-muted-foreground">{t("addressExploreHint")}</p>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          disabled={disabled || locating}
          onClick={useCurrentLocation}
        >
          {locating ? (
            <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden />
          ) : (
            <LocateFixed className="size-3.5 shrink-0" aria-hidden />
          )}
          {t("addressUseLocation")}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          disabled={disabled}
          onClick={() => {
            window.open(yandexMapsHref, "_blank", "noopener,noreferrer");
          }}
        >
          <ExternalLink className="size-3.5 shrink-0" aria-hidden />
          {t("addressOpenYandexMap")}
        </Button>
      </div>

      <div
        className={cn(
          "relative h-52 overflow-hidden rounded-lg border border-border",
          disabled && "pointer-events-none opacity-60",
        )}
      >
        <BusinessAddressMapLeaflet
          center={mapCenter}
          onPick={handleMapPick}
        />
      </div>

      <p className="text-xs text-muted-foreground">{t("addressPickOnMap")}</p>
    </div>
  );
}
