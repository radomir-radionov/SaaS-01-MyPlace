"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, Loader2, LocateFixed, MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import {
  buildGoogleMapsPlaceUrl,
  buildGoogleMapsSearchUrl,
  buildYandexMapsPlaceUrl,
  buildYandexMapsSearchUrl,
} from "@/domains/business/lib/map-external-links";
import type { MapCenter } from "@/domains/business/lib/map-embed";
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

async function fetchMapCenterForAddress(
  address: string,
  signal: AbortSignal,
): Promise<MapCenter | null> {
  const query = address.trim();
  if (query.length < 3) return null;

  const response = await fetch(
    `/api/maps/geocode?address=${encodeURIComponent(query)}`,
    { signal },
  );
  if (!response.ok) return null;

  const data = (await response.json()) as GeocodeResponse;
  if (!Number.isFinite(data.lat) || !Number.isFinite(data.lon)) return null;
  return { lat: data.lat, lon: data.lon };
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

export type BusinessAddressLocationPickerProps = Readonly<{
  value: string;
  onChange: (address: string) => void;
  disabled?: boolean;
  id?: string;
}>;

export function BusinessAddressLocationPicker({
  value,
  onChange,
  disabled = false,
  id,
}: BusinessAddressLocationPickerProps) {
  const t = useTranslations("dashboard.pages.workspace");
  const [mapCenter, setMapCenter] = useState<MapCenter | null>(null);
  const [geocoding, setGeocoding] = useState(false);
  const [locating, setLocating] = useState(false);
  const skipAddressGeocodeRef = useRef(false);

  const syncMapToAddress = useCallback(
    async (address: string, signal: AbortSignal) => {
      const query = address.trim();
      if (query.length < 3) {
        setMapCenter(null);
        return;
      }

      setGeocoding(true);
      try {
        const center = await fetchMapCenterForAddress(query, signal);
        if (!signal.aborted) setMapCenter(center);
      } finally {
        if (!signal.aborted) setGeocoding(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (skipAddressGeocodeRef.current) {
      skipAddressGeocodeRef.current = false;
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void syncMapToAddress(value, controller.signal);
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [syncMapToAddress, value]);

  const applyMapPick = useCallback(
    async (center: MapCenter) => {
      setMapCenter(center);
      setGeocoding(true);
      try {
        const formatted = await fetchAddressForCenter(center);
        if (!formatted) {
          toast.error(t("addressReverseGeocodeFailed"));
          return;
        }
        skipAddressGeocodeRef.current = true;
        onChange(formatted);
      } finally {
        setGeocoding(false);
      }
    },
    [onChange, t],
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
  const placeCenter = mapCenter;
  const googleHref = placeCenter
    ? buildGoogleMapsPlaceUrl(placeCenter)
    : buildGoogleMapsSearchUrl(externalQuery);
  const yandexHref = placeCenter
    ? buildYandexMapsPlaceUrl(placeCenter)
    : buildYandexMapsSearchUrl(externalQuery);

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
          asChild
        >
          <a href={googleHref} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-3.5 shrink-0" aria-hidden />
            {t("addressOpenGoogle")}
          </a>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          disabled={disabled}
          asChild
        >
          <a href={yandexHref} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-3.5 shrink-0" aria-hidden />
            {t("addressOpenYandex")}
          </a>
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
          onPick={(center) => void applyMapPick(center)}
        />
      </div>

      <p className="text-xs text-muted-foreground">{t("addressPickOnMap")}</p>
    </div>
  );
}
