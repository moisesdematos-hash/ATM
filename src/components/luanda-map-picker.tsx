"use client";

import { useEffect, useRef } from "react";
import type * as LeafletType from "leaflet";
import "leaflet/dist/leaflet.css";
import type { GeoPoint } from "@/modules/service-areas/schemas";

interface LuandaMapPickerProps {
  center: GeoPoint;
  radiusKm?: number;
  heightClass?: string;
  onSelectPoint?: (point: GeoPoint) => void;
}

/**
 * Mapa interactivo real de Luanda baseado em OpenStreetMap + Leaflet (custo zero).
 * Permite marcar o pin exacto (bairros sem morada formal) e visualizar o raio real em km.
 */
export function LuandaMapPicker({
  center,
  radiusKm,
  heightClass = "h-72",
  onSelectPoint,
}: LuandaMapPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletType.Map | null>(null);
  const markerRef = useRef<LeafletType.CircleMarker | null>(null);
  const circleRef = useRef<LeafletType.Circle | null>(null);

  useEffect(() => {
    let active = true;
    const container = containerRef.current;
    if (!container) return;

    import("leaflet").then((L) => {
      if (!active || mapRef.current) return;

      const map = L.map(container, {
        center: [center.lat, center.lng],
        zoom: 11,
        zoomControl: true,
      });

      L.tileLayer(
        process.env.NEXT_PUBLIC_MAP_TILE_URL ??
          "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          attribution: "© OpenStreetMap",
          maxZoom: 18,
        }
      ).addTo(map);

      const marker = L.circleMarker([center.lat, center.lng], {
        radius: 9,
        color: "#ffffff",
        weight: 2,
        fillColor: "#ea580c",
        fillOpacity: 1,
      }).addTo(map);

      if (radiusKm && radiusKm > 0) {
        circleRef.current = L.circle([center.lat, center.lng], {
          radius: radiusKm * 1000,
          color: "#ea580c",
          weight: 2,
          fillColor: "#ea580c",
          fillOpacity: 0.12,
        }).addTo(map);
      }

      map.on("click", (ev: LeafletType.LeafletMouseEvent) => {
        if (!onSelectPoint) return;
        const next: GeoPoint = {
          lat: Number(ev.latlng.lat.toFixed(5)),
          lng: Number(ev.latlng.lng.toFixed(5)),
          province: "Luanda",
        };
        marker.setLatLng([next.lat, next.lng]);
        if (circleRef.current) {
          circleRef.current.setLatLng([next.lat, next.lng]);
        }
        onSelectPoint(next);
      });

      mapRef.current = map;
      markerRef.current = marker;
    });

    return () => {
      active = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
        circleRef.current = null;
      }
    };
    // Inicialização única do mapa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;

    marker.setLatLng([center.lat, center.lng]);
    if (circleRef.current && radiusKm && radiusKm > 0) {
      circleRef.current.setLatLng([center.lat, center.lng]);
      circleRef.current.setRadius(radiusKm * 1000);
    }
    map.panTo([center.lat, center.lng], { animate: true });
  }, [center.lat, center.lng, radiusKm]);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
      <div ref={containerRef} className={`${heightClass} w-full bg-slate-200 dark:bg-slate-800`} />
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-600 dark:bg-slate-950 dark:text-slate-400">
        <span>
          Pin: {center.lat.toFixed(4)}, {center.lng.toFixed(4)}
          {radiusKm ? ` • Raio: ${radiusKm} km` : ""}
        </span>
        <span>{onSelectPoint ? "Clique no mapa para ajustar o pin" : "OpenStreetMap · Luanda"}</span>
      </div>
    </div>
  );
}
