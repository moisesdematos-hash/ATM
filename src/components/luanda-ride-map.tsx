"use client";

import { useEffect, useRef } from "react";
import type * as LeafletType from "leaflet";
import "leaflet/dist/leaflet.css";
import type { GeoPoint } from "@/modules/service-areas/schemas";
import { HAZARD_META, type RoadHazard } from "@/modules/map-hazards/catalog";

export interface NearbyVehiclePin {
  id: string;
  label: string;
  point: GeoPoint;
  color?: string;
}

interface LuandaRideMapProps {
  pickup: GeoPoint;
  destination?: GeoPoint;
  routeCoords?: [number, number][];
  nearbyVehicles?: NearbyVehiclePin[];
  hazards?: RoadHazard[];
  serviceRadiusKm?: number;
  serviceCenter?: GeoPoint;
  pickMode?: "none" | "pickup" | "destination";
  onMapPick?: (point: GeoPoint) => void;
  heightClass?: string;
}

export function LuandaRideMap({
  pickup,
  destination,
  routeCoords,
  nearbyVehicles = [],
  hazards = [],
  serviceRadiusKm,
  serviceCenter,
  pickMode = "none",
  onMapPick,
  heightClass = "h-[280px] sm:h-[340px]",
}: LuandaRideMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletType.Map | null>(null);
  const layerGroupRef = useRef<LeafletType.LayerGroup | null>(null);
  const pickModeRef = useRef(pickMode);
  const onMapPickRef = useRef(onMapPick);

  useEffect(() => {
    pickModeRef.current = pickMode;
  }, [pickMode]);

  useEffect(() => {
    onMapPickRef.current = onMapPick;
  }, [onMapPick]);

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

      map.on("click", (evt: LeafletType.LeafletMouseEvent) => {
        if (pickModeRef.current === "none" || !onMapPickRef.current) return;
        const lat = Number(evt.latlng.lat.toFixed(5));
        const lng = Number(evt.latlng.lng.toFixed(5));
        onMapPickRef.current({
          lat,
          lng,
          label: `${lat}, ${lng}`,
        });
      });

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

      // Alertas viários (trânsito, radar, buracos, iluminação, op. stop, escola, perigo)
      for (const hz of hazards) {
        const meta = HAZARD_META[hz.type];
        const icon = L.divIcon({
          className: "cargaao-hazard-pin",
          html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:#ffffff;border:2.5px solid ${meta.color};box-shadow:0 4px 10px rgba(0,0,0,0.28);font-size:13px;line-height:1;">${meta.symbol}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
        L.marker([hz.point.lat, hz.point.lng], { icon })
          .bindTooltip(
            `<div style="font-size:11px;line-height:1.35;"><strong>${meta.symbol} ${meta.label}</strong><br/><span>${hz.zone} — ${hz.description}</span><br/><em style="color:#64748b;">${hz.reportedAt}</em></div>`,
            { direction: "top", offset: [0, -12] }
          )
          .addTo(group);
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

      for (const hz of hazards) {
        const meta = HAZARD_META[hz.type];
        const icon = L.divIcon({
          className: "cargaao-hazard-pin",
          html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:#ffffff;border:2.5px solid ${meta.color};box-shadow:0 4px 10px rgba(0,0,0,0.28);font-size:13px;line-height:1;">${meta.symbol}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
        L.marker([hz.point.lat, hz.point.lng], { icon })
          .bindTooltip(
            `<div style="font-size:11px;line-height:1.35;"><strong>${meta.symbol} ${meta.label}</strong><br/><span>${hz.zone} — ${hz.description}</span><br/><em style="color:#64748b;">${hz.reportedAt}</em></div>`,
            { direction: "top", offset: [0, -12] }
          )
          .addTo(group);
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
          routeCoords && routeCoords.length >= 2
            ? routeCoords
            : [
                [pickup.lat, pickup.lng],
                [destination.lat, destination.lng],
              ],
          { color: "#ea580c", weight: 4, opacity: 0.92 }
        ).addTo(group);

        boundsPoints.push([destination.lat, destination.lng]);
      }

      if (boundsPoints.length >= 2) {
        map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 13 });
      }
    });
  }, [pickup, destination, routeCoords, nearbyVehicles, hazards, serviceRadiusKm, serviceCenter]);

  return (
    <div
      ref={containerRef}
      className={`${heightClass} relative z-0 w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 dark:border-slate-800 dark:bg-slate-800 ${
        pickMode !== "none" ? "cursor-crosshair ring-2 ring-orange-500/70" : ""
      }`}
      aria-label="Mapa de mobilidade e veículos disponíveis em Luanda"
    />
  );
}
