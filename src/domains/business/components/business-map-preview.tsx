"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  buildStaticMapImageUrl,
  type MapCenter,
} from "@/domains/business/lib/map-embed";
import { GoogleMapPin } from "@/domains/business/components/google-map-pin";
import { cn } from "@/shared/lib/utils";

type GeocodeResponse = MapCenter & {
  imageUrl: string;
};

export type BusinessMapPreviewProps = {
  address: string;
  mapCenter?: MapCenter | null;
  directionsUrl?: string | null;
  /** When true, never render an outer link (e.g. inside an edit affordance). */
  disableDirectionsLink?: boolean;
  shellClassName?: string;
};

type MapPreviewShellProps = Readonly<{
  address: string;
  directionsUrl?: string | null;
  disableDirectionsLink?: boolean;
  shellClassName?: string;
  status: "loading" | "ready" | "error";
  imageUrl: string | null;
  onImageError?: () => void;
}>;

function MapPreviewShell({
  address,
  directionsUrl = null,
  disableDirectionsLink = false,
  shellClassName,
  status,
  imageUrl,
  onImageError,
}: MapPreviewShellProps) {
  const t = useTranslations("business.locationExperience");

  const mapContent = (
    <>
      {status === "loading" ? <MapLoadingPlaceholder /> : null}

      {status === "ready" && imageUrl ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- server-rendered map preview */}
          <img
            src={imageUrl}
            alt={t("mapAlt")}
            loading="lazy"
            decoding="async"
            onError={onImageError}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <GoogleMapPin className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-10 w-[27px] -translate-x-1/2 -translate-y-full drop-shadow-[0_3px_8px_rgba(0,0,0,0.35)]" />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-10 bg-gradient-to-t from-black/20 to-transparent"
            aria-hidden
          />
          <span className="absolute bottom-1.5 left-2 z-10 rounded bg-background/90 px-1.5 py-0.5 text-xs font-medium leading-none text-muted-foreground shadow-sm">
            {t("mapAttribution")}
          </span>
        </>
      ) : null}

      {status === "error" ? <MapUnavailable /> : null}
    </>
  );

  const baseShellClassName =
    "relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-brand-border bg-muted shadow-inner transition-shadow group-hover:shadow-md max-[767px]:aspect-[16/8]";

  const resolvedShellClassName = cn(baseShellClassName, shellClassName);

  if (directionsUrl && status === "ready" && !disableDirectionsLink) {
    return (
      <a
        href={directionsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(resolvedShellClassName, "block")}
        aria-label={t("openMapAria", { address })}
      >
        {mapContent}
      </a>
    );
  }

  return <div className={resolvedShellClassName}>{mapContent}</div>;
}

function MapUnavailable() {
  const t = useTranslations("business.locationExperience");
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-muted text-brand-muted">
      <GoogleMapPin className="h-8 w-[22px] opacity-40" />
      <span className="text-xs font-medium uppercase tracking-wider">
        {t("mapUnavailable")}
      </span>
    </div>
  );
}

function MapLoadingPlaceholder() {
  return (
    <div
      className="absolute inset-0 animate-pulse bg-muted"
      aria-hidden
    />
  );
}

function BusinessMapPreviewWithCenter({
  mapCenter,
  ...props
}: BusinessMapPreviewProps & Readonly<{ mapCenter: MapCenter }>) {
  const [status, setStatus] = useState<"ready" | "error">("ready");
  const imageUrl = buildStaticMapImageUrl(mapCenter.lat, mapCenter.lon);

  return (
    <MapPreviewShell
      {...props}
      status={status}
      imageUrl={imageUrl}
      onImageError={() => setStatus("error")}
    />
  );
}

function BusinessMapPreviewGeocode({
  address,
  ...props
}: Omit<BusinessMapPreviewProps, "mapCenter">) {
  const query = address.trim();
  if (query.length < 3) {
    return (
      <MapPreviewShell
        {...props}
        address={address}
        status="error"
        imageUrl={null}
      />
    );
  }

  return (
    <BusinessMapPreviewGeocodeFetcher
      key={query}
      address={query}
      {...props}
    />
  );
}

function BusinessMapPreviewGeocodeFetcher({
  address,
  ...props
}: Omit<BusinessMapPreviewProps, "mapCenter"> & Readonly<{ address: string }>) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    void fetch(`/api/maps/geocode?address=${encodeURIComponent(address)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("geocode failed");
        return res.json() as Promise<GeocodeResponse>;
      })
      .then((data) => {
        setImageUrl(data.imageUrl);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setStatus("error");
      });

    return () => controller.abort();
  }, [address]);

  return (
    <MapPreviewShell
      {...props}
      address={address}
      status={status}
      imageUrl={imageUrl}
      onImageError={() => setStatus("error")}
    />
  );
}

export function BusinessMapPreview({
  address,
  mapCenter = null,
  directionsUrl = null,
  disableDirectionsLink = false,
  shellClassName,
}: BusinessMapPreviewProps) {
  if (mapCenter) {
    return (
      <BusinessMapPreviewWithCenter
        address={address}
        mapCenter={mapCenter}
        directionsUrl={directionsUrl}
        disableDirectionsLink={disableDirectionsLink}
        shellClassName={shellClassName}
      />
    );
  }

  return (
    <BusinessMapPreviewGeocode
      address={address}
      directionsUrl={directionsUrl}
      disableDirectionsLink={disableDirectionsLink}
      shellClassName={shellClassName}
    />
  );
}
