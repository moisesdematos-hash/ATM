"use client";

import { useEffect, useRef } from "react";
import type * as LeafletType from "leaflet";
import "leaflet/dist/leaflet.css";
import { LUANDA_ZONE_PRESETS } from "@/modules/service-areas/schemas";

interface LuandaCorridorLiveMapProps {
  selectedZoneId: string;
  onSelectZone: (zoneId: string) => void;
}

const ZONE_MAP_ENTRIES = [
  { id: "porto", label: "Porto de Luanda", point: LUANDA_ZONE_PRESETS.Luanda! },
  { id: "viana", label: "Viana (Armazém)", point: LUANDA_ZONE_PRESETS.Viana! },
  { id: "talatona", label: "Talatona", point: LUANDA_ZONE_PRESETS.Talatona! },
  { id: "benfica", label: "Benfica", point: LUANDA_ZONE_PRESETS.Benfica! },
  { id: "kilamba", label: "Kilamba", point: LUANDA_ZONE_PRESETS.Kilamba! },
  { id: "cacuaco", label: "Cacuaco", point: LUANDA_ZONE_PRESETS.Cacuaco! },
] as const;

export function LuandaCorridorLiveMap({
  selectedZoneId,
  onSelectZone,
}: LuandaCorridorLiveMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletType.Map | null>(null);
  const markersRef = useRef<Record<string, LeafletType.CircleMarker>>({});

  useEffect(() => {
    let active = true;
    const container = containerRef.current;
    if (!container) return;

    import("leaflet").then((L) => {
      if (!active || mapRef.current) return;

      const map = L.map(container, {
        center: [-8.895, 13.275],
        zoom: 11,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      L.tileLayer(
        process.env.NEXT_PUBLIC_MAP_TILE_URL ??
          "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          attribution: "© OpenStreetMap",
          maxZoom: 18,
        }
      ).addTo(map);

      // Raio de cobertura declarada de referência em Luanda
      L.circle([LUANDA_ZONE_PRESETS.Viana!.lat, LUANDA_ZONE_PRESETS.Viana!.lng], {
        radius: 18000,
        color: "#ea580c",
        weight: 1.5,
        dashArray: "6 6",
        fillColor: "#ea580c",
        fillOpacity: 0.08,
      }).addTo(map);

      // Rota multidestino real: Viana -> Talatona -> Benfica -> Kilamba -> Cacuaco
      const routeCoords: [number, number][] = [
        [LUANDA_ZONE_PRESETS.Viana!.lat, LUANDA_ZONE_PRESETS.Viana!.lng],
        [LUANDA_ZONE_PRESETS.Talatona!.lat, LUANDA_ZONE_PRESETS.Talatona!.lng],
        [LUANDA_ZONE_PRESETS.Benfica!.lat, LUANDA_ZONE_PRESETS.Benfica!.lng],
        [LUANDA_ZONE_PRESETS.Kilamba!.lat, LUANDA_ZONE_PRESETS.Kilamba!.lng],
        [LUANDA_ZONE_PRESETS.Cacuaco!.lat, LUANDA_ZONE_PRESETS.Cacuaco!.lng],
      ];
      L.polyline(routeCoords, {
        color: "#ea580c",
        weight: 3,
        opacity: 0.9,
      }).addTo(map);

      // Marcadores interactivos por zona
      const markers: Record<string, LeafletType.CircleMarker> = {};
      for (const entry of ZONE_MAP_ENTRIES) {
        const isSelected = entry.id === selectedZoneId;
        const marker = L.circleMarker([entry.point.lat, entry.point.lng], {
          radius: entry.id === "viana" ? 9 : isSelected ? 8 : 6.5,
          color: "#ffffff",
          weight: 2,
          fillColor: entry.id === "viana" || isSelected ? "#ea580c" : "#0f172a",
          fillOpacity: 1,
        })
          .bindTooltip(entry.label, { direction: "top", offset: [0, -8] })
          .on("click", () => onSelectZone(entry.id))
          .addTo(map);
        markers[entry.id] = marker;
      }

      mapRef.current = map;
      markersRef.current = markers;
    });

    return () => {
      active = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markersRef.current = {};
      }
    };
    // Inicialização única do mapa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    for (const entry of ZONE_MAP_ENTRIES) {
      const marker = markersRef.current[entry.id];
      if (!marker) continue;
      const isSelected = entry.id === selectedZoneId;
      marker.setStyle({
        fillColor: entry.id === "viana" || isSelected ? "#ea580c" : "#0f172a",
        radius: entry.id === "viana" ? 9 : isSelected ? 8 : 6.5,
      });
    }
  }, [selectedZoneId]);

  return (
    <div
      ref={containerRef}
      className="h-[310px] w-full overflow-hidden rounded-xl border border-[var(--ed-border)] bg-[var(--ed-bg)]"
      aria-label="Mapa real de Luanda com corredores operacionais do CargaAO"
    />
  );
}
