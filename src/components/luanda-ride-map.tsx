"use client";

import { useEffect, useRef } from "react";
import type * as LeafletType from "leaflet";
import "leaflet/dist/leaflet.css";
import type { GeoPoint } from "@/modules/service-areas/schemas";

export interface NearbyVehiclePin {
  id: string;
  label: string;
  point: GeoPoint;
  color?: string;
}

interface LuandaRideMapProps {
  pickup: GeoPoint;
  destination?: GeoPoint;
  nearbyVehicles?: NearbyVehiclePin[];
  serviceRadiusKm?: number;
  serviceCenter?: GeoPoint;
  heightClass?: string;
}

export function LuandaRideMap({
  pickup,
  destination,
  nearbyVehicles = [],
  serviceRadiusKm,
  serviceCenter,
  heightClass = "h-[280px] sm:h-[340px]",
}: LuandaRideMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletType.Map | null>(null);
  const layerGroupRef = useRef<LeafletType.LayerGroup | null>(null);

  useEffect(() => {
    let active = true;
    const container = containerRef.current;
    if (!container) return;

    import("leaflet").then((L) => {
      if (!active || mapRef.current) return;

      const map = L.map(container, {
        center: [pickup.lat, pickup.lng],
        zoom: 12,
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

      layerGroupRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;

      // Força recálculo de dimensões e desenho imediato da camada inicial
      map.invalidateSize();
      drawLayers(L, map, layerGroupRef.current);
      window.setTimeout(() => {
        if (mapRef.current) {
          mapRef.current.invalidateSize();
          drawLayers(L, mapRef.current, layerGroupRef.current!);
        }
      }, 150);
    });

    function drawLayers(
      L: typeof LeafletType,
      map: LeafletType.Map,
      group: LeafletType.LayerGroup
    ) {
      group.clearLayers();
      const boundsPoints: [number, number][] = [[pickup.lat, pickup.lng]];

      // Raio de área declarada (modo motorista)
      if (serviceCenter && serviceRadiusKm && serviceRadiusKm > 0) {
        L.circle([serviceCenter.lat, serviceCenter.lng], {
          radius: serviceRadiusKm * 1000,
          color: "#10b981",
          weight: 2,
          dashArray: "6 6",
          fillColor: "#10b981",
          fillOpacity: 0.09,
        }).addTo(group);
      }

      // Veículos disponíveis por perto
      for (const v of nearbyVehicles) {
        L.circleMarker([v.point.lat, v.point.lng], {
          radius: 7,
          color: "#ffffff",
          weight: 2,
          fillColor: v.color ?? "#0f172a",
          fillOpacity: 0.95,
        })
          .bindTooltip(v.label, { direction: "top", offset: [0, -8] })
          .addTo(group);
        boundsPoints.push([v.point.lat, v.point.lng]);
      }

      // Origem (verde)
      L.circleMarker([pickup.lat, pickup.lng], {
        radius: 9,
        color: "#ffffff",
        weight: 2.5,
        fillColor: "#10b981",
        fillOpacity: 1,
      })
        .bindTooltip(pickup.label ?? "Recolha / Localização actual", {
          direction: "top",
          offset: [0, -8],
        })
        .addTo(group);

      // Destino (laranja) + rota
      if (destination) {
        L.circleMarker([destination.lat, destination.lng], {
          radius: 9,
          color: "#ffffff",
          weight: 2.5,
          fillColor: "#ea580c",
          fillOpacity: 1,
        })
          .bindTooltip(destination.label ?? "Destino", {
            direction: "top",
            offset: [0, -8],
          })
          .addTo(group);

        L.polyline(
          [
            [pickup.lat, pickup.lng],
            [destination.lat, destination.lng],
          ],
          { color: "#ea580c", weight: 3.5, opacity: 0.9 }
        ).addTo(group);

        boundsPoints.push([destination.lat, destination.lng]);
      }

      if (boundsPoints.length >= 2) {
        map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 13 });
      } else {
        map.setView([pickup.lat, pickup.lng], 12);
      }
    }

    return () => {
      active = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    import("leaflet").then((L) => {
      group.clearLayers();
      const boundsPoints: [number, number][] = [[pickup.lat, pickup.lng]];

      if (serviceCenter && serviceRadiusKm && serviceRadiusKm > 0) {
        L.circle([serviceCenter.lat, serviceCenter.lng], {
          radius: serviceRadiusKm * 1000,
          color: "#10b981",
          weight: 2,
          dashArray: "6 6",
          fillColor: "#10b981",
          fillOpacity: 0.09,
        }).addTo(group);
      }

      for (const v of nearbyVehicles) {
        L.circleMarker([v.point.lat, v.point.lng], {
          radius: 7,
          color: "#ffffff",
          weight: 2,
          fillColor: v.color ?? "#0f172a",
          fillOpacity: 0.95,
        })
          .bindTooltip(v.label, { direction: "top", offset: [0, -8] })
          .addTo(group);
        boundsPoints.push([v.point.lat, v.point.lng]);
      }

      L.circleMarker([pickup.lat, pickup.lng], {
        radius: 9,
        color: "#ffffff",
        weight: 2.5,
        fillColor: "#10b981",
        fillOpacity: 1,
      })
        .bindTooltip(pickup.label ?? "Recolha / Localização actual", {
          direction: "top",
          offset: [0, -8],
        })
        .addTo(group);

      if (destination) {
        L.circleMarker([destination.lat, destination.lng], {
          radius: 9,
          color: "#ffffff",
          weight: 2.5,
          fillColor: "#ea580c",
          fillOpacity: 1,
        })
          .bindTooltip(destination.label ?? "Destino", {
            direction: "top",
            offset: [0, -8],
          })
          .addTo(group);

        L.polyline(
          [
            [pickup.lat, pickup.lng],
            [destination.lat, destination.lng],
          ],
          { color: "#ea580c", weight: 3.5, opacity: 0.9 }
        ).addTo(group);

        boundsPoints.push([destination.lat, destination.lng]);
      }

      if (boundsPoints.length >= 2) {
        map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 13 });
      }
    });
  }, [pickup, destination, nearbyVehicles, serviceRadiusKm, serviceCenter]);

  return (
    <div
      ref={containerRef}
      className={`${heightClass} relative z-0 w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 dark:border-slate-800 dark:bg-slate-800`}
      aria-label="Mapa de mobilidade e veículos disponíveis em Luanda"
    />
  );
}
