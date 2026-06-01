"use client";

import { useEffect } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";
import type { MapCenter } from "@/domains/business/lib/map-embed";
import { cn } from "@/shared/lib/utils";

import "leaflet/dist/leaflet.css";

const DEFAULT_CENTER: MapCenter = { lat: 55.7558, lon: 37.6174 };
const DEFAULT_ZOOM = 14;

const pinIcon = L.divIcon({
  className: "",
  html: `<span style="display:block;width:27px;height:40px;margin-left:-13.5px;margin-top:-40px;background:#ea4335;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 3px 8px rgba(0,0,0,0.35)"></span>`,
  iconSize: [27, 40],
  iconAnchor: [13.5, 40],
});

function MapViewportSync({ center }: Readonly<{ center: MapCenter }>) {
  const map = useMap();

  useEffect(() => {
    // Avoid animated transitions in dialog context; Leaflet animations can crash
    // when the map container mounts/unmounts quickly.
    map.setView([center.lat, center.lon], map.getZoom(), { animate: false });
  }, [center.lat, center.lon, map]);

  useEffect(() => {
    const safeInvalidate = () => {
      const container = map.getContainer();
      if (!container?.isConnected) return;
      try {
        map.invalidateSize({ animate: false });
      } catch {
        // ignore teardown race conditions
      }
    };

    const frame = window.requestAnimationFrame(safeInvalidate);
    const timers = [120, 300].map((delay) =>
      window.setTimeout(safeInvalidate, delay),
    );
    return () => {
      window.cancelAnimationFrame(frame);
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [map, center.lat, center.lon]);

  return null;
}

function MapSizeObserver() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const invalidate = () => {
      if (!container?.isConnected) return;
      try {
        map.invalidateSize({ animate: false });
      } catch {
        // ignore teardown race conditions
      }
    };

    const frame = window.requestAnimationFrame(invalidate);
    const timers = [120, 300, 600].map((delay) =>
      window.setTimeout(invalidate, delay),
    );

    const observer = new ResizeObserver(() => {
      invalidate();
    });
    observer.observe(container);

    return () => {
      window.cancelAnimationFrame(frame);
      for (const timer of timers) window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [map]);

  return null;
}

function MapAttributionCleanup() {
  const map = useMap();

  useEffect(() => {
    map.attributionControl?.setPrefix("");
  }, [map]);

  return null;
}

function MapClickHandler({ onPick }: Readonly<{ onPick: (center: MapCenter) => void }>) {
  useMapEvents({
    click(event) {
      onPick({ lat: event.latlng.lat, lon: event.latlng.lng });
    },
  });
  return null;
}

export type BusinessAddressMapLeafletProps = Readonly<{
  center: MapCenter | null;
  onPick: (center: MapCenter) => void;
  markers?: ReadonlyArray<{
    id: number;
    name: string;
    lat: number;
    lon: number;
  }>;
  className?: string;
}>;

export function BusinessAddressMapLeaflet({
  center,
  onPick,
  markers = [],
  className,
}: BusinessAddressMapLeafletProps) {
  const mapCenter = center ?? DEFAULT_CENTER;

  return (
    <div className={cn("h-full w-full overflow-hidden rounded-lg", className)}>
      <MapContainer
        center={[mapCenter.lat, mapCenter.lon]}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom
        className="h-full w-full rounded-lg"
        style={{ height: "100%", width: "100%" }}
        zoomAnimation={false}
        fadeAnimation={false}
        markerZoomAnimation={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapAttributionCleanup />
        <MapSizeObserver />
        <MapViewportSync center={mapCenter} />
        <MapClickHandler onPick={onPick} />
        {markers.map((marker) => (
          <Marker
            key={`catalog-${marker.id}`}
            position={[marker.lat, marker.lon]}
            icon={pinIcon}
            eventHandlers={{
              click() {
                onPick({ lat: marker.lat, lon: marker.lon });
              },
            }}
          >
            <Tooltip permanent direction="top" offset={[0, -30]}>
              {marker.name}
            </Tooltip>
          </Marker>
        ))}
        <Marker
          position={[mapCenter.lat, mapCenter.lon]}
          icon={pinIcon}
          draggable
          eventHandlers={{
            dragend(event) {
              const marker = event.target;
              const { lat, lng: lon } = marker.getLatLng();
              onPick({ lat, lon });
            },
          }}
        />
      </MapContainer>
    </div>
  );
}
