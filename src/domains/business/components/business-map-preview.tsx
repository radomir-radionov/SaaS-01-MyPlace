"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  buildStaticMapImageUrl,
  type MapCenter,
} from "@/domains/business/lib/map-embed";
import { GoogleMapPin } from "@/domains/business/components/google-map-pin";

type GeocodeResponse = MapCenter & {
  imageUrl: string;
};

export type BusinessMapPreviewProps = {
  address: string;
  mapCenter?: MapCenter | null;
  directionsUrl?: string | null;
  /** When true, never render an outer link (e.g. inside an edit affordance). */
  disableDirectionsLink?: boolean;
};

export function BusinessMapPreview({
  address,
  mapCenter = null,
  directionsUrl = null,
  disableDirectionsLink = false,
}: BusinessMapPreviewProps) {
  const t = useTranslations("business.locationExperience");
  const [imageUrl, setImageUrl] = useState<string | null>(() =>
    mapCenter ? buildStaticMapImageUrl(mapCenter.lat, mapCenter.lon) : null,
  );
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">(
    () => (mapCenter ? "ready" : "loading"),
  );

  useEffect(() => {
    if (mapCenter) {
      setImageUrl(buildStaticMapImageUrl(mapCenter.lat, mapCenter.lon));
      setStatus("ready");
      return;
    }

    const query = address.trim();
    if (query.length < 3) {
      setStatus("error");
      return;
    }

    const controller = new AbortController();
    setStatus("loading");
    setImageUrl(null);

    void fetch(`/api/maps/geocode?address=${encodeURIComponent(query)}`, {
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
  }, [address, mapCenter]);

  const mapContent = (
    <>
      {status === "loading" ? (
        <div
          className="absolute inset-0 animate-pulse bg-[#e8eaed]"
          aria-hidden
        />
      ) : null}

      {status === "ready" && imageUrl ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- server-rendered map preview */}
          <img
            src={imageUrl}
            alt={t("mapAlt")}
            loading="lazy"
            decoding="async"
            onError={() => setStatus("error")}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <GoogleMapPin className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-10 w-[27px] -translate-x-1/2 -translate-y-full drop-shadow-[0_3px_8px_rgba(0,0,0,0.35)]" />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-10 bg-gradient-to-t from-black/20 to-transparent"
            aria-hidden
          />
          <span className="absolute bottom-1.5 left-2 z-10 rounded bg-white/90 px-1.5 py-0.5 text-[9px] font-medium leading-none text-neutral-600 shadow-sm">
            {t("mapAttribution")}
          </span>
        </>
      ) : null}

      {status === "error" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[#e8eaed] text-brand-muted">
          <GoogleMapPin className="h-8 w-[22px] opacity-40" />
          <span className="text-[10px] font-medium uppercase tracking-wider">
            {t("mapUnavailable")}
          </span>
        </div>
      ) : null}
    </>
  );

  const shellClassName =
    "relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-brand-border bg-[#e8eaed] shadow-inner transition-shadow group-hover:shadow-md";

  if (directionsUrl && status === "ready" && !disableDirectionsLink) {
    return (
      <a
        href={directionsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`${shellClassName} block`}
        aria-label={t("openMapAria", { address })}
      >
        {mapContent}
      </a>
    );
  }

  return <div className={shellClassName}>{mapContent}</div>;
}
