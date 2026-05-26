"use client";

import { useEffect } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";

import type { MapCenter } from "@/domains/business/lib/map-embed";

import "leaflet/dist/leaflet.css";

const DEFAULT_CENTER: MapCenter = { lat: 55.7558, lon: 37.6174 };
const DEFAULT_ZOOM = 14;

const pinIcon = L.divIcon({
  className: "",
  html: `<span style="display:block;width:27px;height:40px;margin-left:-13.5px;margin-top:-40px;background:#ea4335;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 3px 8px rgba(0,0,0,0.35)"></span>`,
  iconSize: [27, 40],
  iconAnchor: [13.5, 40],
});

type MapViewportSyncProps = Readonly<{
  center: MapCenter;
}>;

function MapViewportSync({ center }: MapViewportSyncProps) {
  const map = useMap();

  useEffect(() => {
    map.setView([center.lat, center.lon], map.getZoom(), { animate: true });
  }, [center.lat, center.lon, map]);

  return null;
}

type MapClickHandlerProps = Readonly<{
  onPick: (center: MapCenter) => void;
}>;

function MapClickHandler({ onPick }: MapClickHandlerProps) {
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
  className?: string;
}>;

export function BusinessAddressMapLeaflet({
  center,
  onPick,
  className,
}: BusinessAddressMapLeafletProps) {
  const mapCenter = center ?? DEFAULT_CENTER;

  return (
    <div className={className}>
      <MapContainer
        center={[mapCenter.lat, mapCenter.lon]}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom
        className="h-full w-full rounded-lg"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapViewportSync center={mapCenter} />
        <MapClickHandler onPick={onPick} />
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
