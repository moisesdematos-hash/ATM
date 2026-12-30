"use client";

import { useEffect, useRef } from "react";
import type * as LeafletType from "leaflet";
import "leaflet/dist/leaflet.css";
import type { GeoPoint } from "@/modules/service-areas/schemas";
import { HAZARD_META, type RoadHazard } from "@/modules/map-hazards/catalog";
import type {
  DemandHeatZone,
  DriverPoi,
  HeavyRestriction,
} from "@/modules/map-hazards/layers";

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
  altRoutes?: [number, number][][];
  liveTruckPoint?: GeoPoint | null;
  nearbyVehicles?: NearbyVehiclePin[];
  hazards?: RoadHazard[];
  restrictions?: HeavyRestriction[];
  pois?: DriverPoi[];
  heatmapZones?: DemandHeatZone[];
  serviceRadiusKm?: number;
  serviceCenter?: GeoPoint;
  pickMode?: "none" | "pickup" | "destination";
  onMapPick?: (point: GeoPoint) => void;
  heightClass?: string;
}

const LIGHT_TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL ??
  "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const DARK_TILE_URL =
  "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";

function isDarkModeActive(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

export function LuandaRideMap({
  pickup,
  destination,
  routeCoords,
  altRoutes = [],
  liveTruckPoint,
  nearbyVehicles = [],
  hazards = [],
  restrictions = [],
  pois = [],
  heatmapZones = [],
  serviceRadiusKm,
  serviceCenter,
  pickMode = "none",
  onMapPick,
  heightClass = "h-[280px] sm:h-[340px]",
}: LuandaRideMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletType.Map | null>(null);
  const tileLayerRef = useRef<LeafletType.TileLayer | null>(null);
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
    let observer: MutationObserver | null = null;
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

      const attachTile = (dark: boolean) => {
        if (tileLayerRef.current) {
          map.removeLayer(tileLayerRef.current);
        }
        tileLayerRef.current = L.tileLayer(dark ? DARK_TILE_URL : LIGHT_TILE_URL, {
          attribution: dark ? "© CARTO · © OpenStreetMap" : "© OpenStreetMap",
          maxZoom: 18,
        }).addTo(map);
        tileLayerRef.current.bringToBack();
      };

      // Modo noturno automático seguindo o tema escuro/claro do site
      attachTile(isDarkModeActive());
      let lastDark = isDarkModeActive();
      observer = new MutationObserver(() => {
        const nextDark = isDarkModeActive();
        if (nextDark !== lastDark && mapRef.current) {
          lastDark = nextDark;
          attachTile(nextDark);
        }
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });

      layerGroupRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;

      map.on("click", (evt: LeafletType.LeafletMouseEvent) => {
        if (pickModeRef.current === "none" || !onMapPickRef.current) return;
        const lat = Number(evt.latlng.lat.toFixed(5));
        const lng = Number(evt.latlng.lng.toFixed(5));
        onMapPickRef.current({ lat, lng, label: `${lat}, ${lng}` });
      });

      map.invalidateSize();
      drawOverlay(L, map, layerGroupRef.current, true);
      window.setTimeout(() => {
        if (mapRef.current && layerGroupRef.current) {
          mapRef.current.invalidateSize();
          drawOverlay(L, mapRef.current, layerGroupRef.current, true);
        }
      }, 150);
    });

    function drawOverlay(
      L: typeof LeafletType,
      map: LeafletType.Map,
      group: LeafletType.LayerGroup,
      fitView: boolean
    ) {
      group.clearLayers();
      const boundsPoints: [number, number][] = [[pickup.lat, pickup.lng]];

      // 7. Mapa de calor de procura (Motorista)
      for (const z of heatmapZones) {
        const isHigh = z.intensity === "high";
        L.circle([z.point.lat, z.point.lng], {
          radius: z.radiusMeters,
          color: isHigh ? "#ea580c" : "#f59e0b",
          weight: 1.5,
          opacity: 0.55,
          fillColor: isHigh ? "#ef4444" : "#f59e0b",
          fillOpacity: isHigh ? 0.22 : 0.14,
        })
          .bindTooltip(
            `<div style="font-size:11px;"><strong>🔥 ${z.label}</strong><br/>~${z.requestsPerHour} pedidos/hora</div>`,
            { direction: "top" }
          )
          .addTo(group);
      }

      // Raio de área declarada (modo motorista)
      if (serviceCenter && serviceRadiusKm && serviceRadiusKm > 0) {
        L.circle([serviceCenter.lat, serviceCenter.lng], {
          radius: serviceRadiusKm * 1000,
          color: "#10b981",
          weight: 2,
          dashArray: "6 6",
          fillColor: "#10b981",
          fillOpacity: 0.08,
        }).addTo(group);
      }

      // 2. Rotas alternativas (cinza tracejado por baixo)
      for (const alt of altRoutes) {
        if (alt.length >= 2) {
          L.polyline(alt, {
            color: "#64748b",
            weight: 3.5,
            opacity: 0.65,
            dashArray: "8 6",
          }).addTo(group);
        }
      }

      // Rota principal (laranja)
      if (destination) {
        L.polyline(
          routeCoords && routeCoords.length >= 2
            ? routeCoords
            : [
                [pickup.lat, pickup.lng],
                [destination.lat, destination.lng],
              ],
          { color: "#ea580c", weight: 4.5, opacity: 0.95 }
        ).addTo(group);
        boundsPoints.push([destination.lat, destination.lng]);
      }

      // 3. Restrições para camiões pesados
      for (const r of restrictions) {
        const icon = L.divIcon({
          className: "cargaao-restriction-pin",
          html: `<div style="display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:8px;background:#fef2f2;border:2px solid #dc2626;box-shadow:0 3px 8px rgba(0,0,0,0.28);font-size:12px;line-height:1;">${r.symbol}</div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        });
        L.marker([r.point.lat, r.point.lng], { icon })
          .bindTooltip(
            `<div style="font-size:11px;line-height:1.35;"><strong>${r.symbol} ${r.label}</strong><br/>${r.reason}</div>`,
            { direction: "top", offset: [0, -10] }
          )
          .addTo(group);
      }

      // 4. Pontos úteis para motoristas (combustível, parque, oficina, balança)
      for (const p of pois) {
        const icon = L.divIcon({
          className: "cargaao-poi-pin",
          html: `<div style="display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:8px;background:#f0f9ff;border:2px solid #0284c7;box-shadow:0 3px 8px rgba(0,0,0,0.25);font-size:12px;line-height:1;">${p.symbol}</div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        });
        L.marker([p.point.lat, p.point.lng], { icon })
          .bindTooltip(
            `<div style="font-size:11px;"><strong>${p.symbol} ${p.label}</strong><br/>${p.zone}</div>`,
            { direction: "top", offset: [0, -10] }
          )
          .addTo(group);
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

      // 1. Alertas viários (9 categorias)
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
            `<div style="font-size:11px;line-height:1.35;"><strong>${meta.symbol} ${meta.label}</strong><br/><span>${hz.zone} — ${hz.description}</span><br/><em style="color:#64748b;">${hz.reportedAt} · 👍 ${hz.confirmCount ?? 1}</em></div>`,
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

      // Destino (laranja)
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
      }

      // 6. Camião em trânsito ao vivo
      if (liveTruckPoint) {
        const truckIcon = L.divIcon({
          className: "cargaao-live-truck",
          html: `<div style="display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9999px;background:#0f172a;border:3px solid #f97316;box-shadow:0 0 0 6px rgba(249,115,22,0.28);font-size:16px;line-height:1;">🚚</div>`,
          iconSize: [34, 34],
          iconAnchor: [17, 17],
        });
        L.marker([liveTruckPoint.lat, liveTruckPoint.lng], { icon: truckIcon, zIndexOffset: 900 })
          .bindTooltip("Viatura em trânsito (ao vivo)", { direction: "top", offset: [0, -16] })
          .addTo(group);
      }

      if (fitView && boundsPoints.length >= 2) {
        map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 13 });
      }
    }

    return () => {
      active = false;
      observer?.disconnect();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        tileLayerRef.current = null;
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

      for (const z of heatmapZones) {
        const isHigh = z.intensity === "high";
        L.circle([z.point.lat, z.point.lng], {
          radius: z.radiusMeters,
          color: isHigh ? "#ea580c" : "#f59e0b",
          weight: 1.5,
          opacity: 0.55,
          fillColor: isHigh ? "#ef4444" : "#f59e0b",
          fillOpacity: isHigh ? 0.22 : 0.14,
        })
          .bindTooltip(
            `<div style="font-size:11px;"><strong>🔥 ${z.label}</strong><br/>~${z.requestsPerHour} pedidos/hora</div>`,
            { direction: "top" }
          )
          .addTo(group);
      }

      if (serviceCenter && serviceRadiusKm && serviceRadiusKm > 0) {
        L.circle([serviceCenter.lat, serviceCenter.lng], {
          radius: serviceRadiusKm * 1000,
          color: "#10b981",
          weight: 2,
          dashArray: "6 6",
          fillColor: "#10b981",
          fillOpacity: 0.08,
        }).addTo(group);
      }

      for (const alt of altRoutes) {
        if (alt.length >= 2) {
          L.polyline(alt, {
            color: "#64748b",
            weight: 3.5,
            opacity: 0.65,
            dashArray: "8 6",
          }).addTo(group);
        }
      }

      if (destination) {
        L.polyline(
          routeCoords && routeCoords.length >= 2
            ? routeCoords
            : [
                [pickup.lat, pickup.lng],
                [destination.lat, destination.lng],
              ],
          { color: "#ea580c", weight: 4.5, opacity: 0.95 }
        ).addTo(group);
        boundsPoints.push([destination.lat, destination.lng]);
      }

      for (const r of restrictions) {
        const icon = L.divIcon({
          className: "cargaao-restriction-pin",
          html: `<div style="display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:8px;background:#fef2f2;border:2px solid #dc2626;box-shadow:0 3px 8px rgba(0,0,0,0.28);font-size:12px;line-height:1;">${r.symbol}</div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        });
        L.marker([r.point.lat, r.point.lng], { icon })
          .bindTooltip(
            `<div style="font-size:11px;line-height:1.35;"><strong>${r.symbol} ${r.label}</strong><br/>${r.reason}</div>`,
            { direction: "top", offset: [0, -10] }
          )
          .addTo(group);
      }

      for (const p of pois) {
        const icon = L.divIcon({
          className: "cargaao-poi-pin",
          html: `<div style="display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:8px;background:#f0f9ff;border:2px solid #0284c7;box-shadow:0 3px 8px rgba(0,0,0,0.25);font-size:12px;line-height:1;">${p.symbol}</div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        });
        L.marker([p.point.lat, p.point.lng], { icon })
          .bindTooltip(
            `<div style="font-size:11px;"><strong>${p.symbol} ${p.label}</strong><br/>${p.zone}</div>`,
            { direction: "top", offset: [0, -10] }
          )
          .addTo(group);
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
            `<div style="font-size:11px;line-height:1.35;"><strong>${meta.symbol} ${meta.label}</strong><br/><span>${hz.zone} — ${hz.description}</span><br/><em style="color:#64748b;">${hz.reportedAt} · 👍 ${hz.confirmCount ?? 1}</em></div>`,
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
      }

      if (liveTruckPoint) {
        const truckIcon = L.divIcon({
          className: "cargaao-live-truck",
          html: `<div style="display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9999px;background:#0f172a;border:3px solid #f97316;box-shadow:0 0 0 6px rgba(249,115,22,0.28);font-size:16px;line-height:1;">🚚</div>`,
          iconSize: [34, 34],
          iconAnchor: [17, 17],
        });
        L.marker([liveTruckPoint.lat, liveTruckPoint.lng], { icon: truckIcon, zIndexOffset: 900 })
          .bindTooltip("Viatura em trânsito (ao vivo)", { direction: "top", offset: [0, -16] })
          .addTo(group);
      }

      if (!liveTruckPoint && boundsPoints.length >= 2) {
        map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 13 });
      }
    });
  }, [
    pickup,
    destination,
    routeCoords,
    altRoutes,
    liveTruckPoint,
    nearbyVehicles,
    hazards,
    restrictions,
    pois,
    heatmapZones,
    serviceRadiusKm,
    serviceCenter,
  ]);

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
