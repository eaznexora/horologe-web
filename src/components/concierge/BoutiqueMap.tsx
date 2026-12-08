"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export const BOUTIQUE_COORDS: [number, number] = [
  18.9313818,
  72.832082,
];

interface BoutiqueMapProps {
  lat?: string | number;
  lng?: string | number;
  googleMapsUrl: string;
}

function resolveCoords(lat?: string | number, lng?: string | number): [number, number] {
  const parsedLat = typeof lat === "number" ? lat : parseFloat(String(lat ?? ""));
  const parsedLng = typeof lng === "number" ? lng : parseFloat(String(lng ?? ""));
  if (Number.isFinite(parsedLat) && Number.isFinite(parsedLng)) {
    return [parsedLat, parsedLng];
  }
  return BOUTIQUE_COORDS;
}

export default function BoutiqueMap({ lat, lng, googleMapsUrl }: BoutiqueMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const mapsUrlRef = useRef<string>(googleMapsUrl);

  mapsUrlRef.current = googleMapsUrl;

  useEffect(() => {
    if (!containerRef.current || mapInstanceRef.current) return;

    const coords = resolveCoords(lat, lng);

    const map = L.map(containerRef.current, {
      center: coords,
      zoom: 17,
      zoomSnap: 0.5,
      minZoom: 12,
      maxZoom: 20,
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: true,
      touchZoom: true,
      doubleClickZoom: true,
      dragging: true,
    });

    L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
      maxZoom: 20,
    }).addTo(map);

    const crestIcon = L.divIcon({
      className: "horologe-leaflet-crest-pin",
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;" title="Horologe Royale Boutique — Open in Google Maps">
          <div style="width:42px;height:42px;border-radius:9999px;background:#2C241E;border:2px solid #5C4529;padding:6px;box-shadow:0 8px 20px rgba(44,36,30,0.38);display:flex;align-items:center;justify-content:center;">
            <img src="/favicon.png" alt="Horologe Royale Crest" style="width:100%;height:100%;object-fit:contain;display:block;" />
          </div>
          <div style="width:12px;height:4px;background:rgba(0,0,0,0.35);border-radius:9999px;filter:blur(1px);margin-top:2px;"></div>
        </div>
      `,
      iconSize: [42, 48],
      iconAnchor: [21, 21],
    });

    const marker = L.marker(coords, {
      icon: crestIcon,
      title: "Horologe Royale Boutique — Open in Google Maps",
    }).addTo(map);

    marker.on("click", () => {
      if (typeof window !== "undefined") {
        window.open(mapsUrlRef.current, "_blank", "noopener,noreferrer");
      }
    });

    mapInstanceRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
    // Initialize map once; coordinate updates are handled in the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current || !markerRef.current) return;
    const coords = resolveCoords(lat, lng);
    markerRef.current.setLatLng(coords);
    mapInstanceRef.current.setView(coords, mapInstanceRef.current.getZoom(), {
      animate: false,
    });
  }, [lat, lng]);

  return (
    <div className="relative z-0 isolate w-full h-full">
      <div
        ref={containerRef}
        className="relative z-0 isolate w-full h-full [&_.leaflet-tile-pane]:sepia-[.38] [&_.leaflet-tile-pane]:saturate-[.72] [&_.leaflet-tile-pane]:brightness-[1.01] [&_.leaflet-tile-pane]:contrast-[0.94]"
        aria-label="Interactive map centered on Horologe Royale Flagship Boutique"
      />

      {/* Editorial + / - Zoom Controls positioned cleanly below the top-right Directions card */}
      <div className="absolute top-16 right-4 z-20 flex flex-col border border-[#2C241E]/20 bg-[#FDFBF7]/95 backdrop-blur-md shadow-sm rounded-none overflow-hidden">
        <button
          type="button"
          onClick={() => mapInstanceRef.current?.zoomIn()}
          aria-label="Zoom in map"
          className="w-8 h-8 flex items-center justify-center text-[#2C241E] hover:bg-[#EFE8DD] transition-colors font-serif text-base leading-none border-b border-[#2C241E]/15 cursor-pointer select-none"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => mapInstanceRef.current?.zoomOut()}
          aria-label="Zoom out map"
          className="w-8 h-8 flex items-center justify-center text-[#2C241E] hover:bg-[#EFE8DD] transition-colors font-serif text-base leading-none cursor-pointer select-none"
        >
          &minus;
        </button>
      </div>
    </div>
  );
}
