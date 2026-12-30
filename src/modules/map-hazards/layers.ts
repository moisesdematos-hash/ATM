import type { GeoPoint } from "@/modules/service-areas/schemas";

export interface HeavyRestriction {
  id: string;
  label: string;
  reason: string;
  kind: "low_bridge" | "narrow_road" | "heavy_ban" | "four_by_four";
  symbol: string;
  point: GeoPoint;
}

export interface DriverPoi {
  id: string;
  label: string;
  zone: string;
  kind: "fuel" | "truck_park" | "workshop" | "toll" | "scale";
  symbol: string;
  point: GeoPoint;
}

export interface DemandHeatZone {
  id: string;
  label: string;
  intensity: "high" | "medium";
  radiusMeters: number;
  point: GeoPoint;
  requestsPerHour: number;
}

export const HEAVY_VEHICLE_SLUGS = new Set<string>([
  "tautliner",
  "flatbed-truck",
  "dump-truck",
  "container-20ft",
  "container-40ft",
  "sidelifter",
  "munck",
  "lowbed",
  "fuel-tanker",
]);

export const LUANDA_HEAVY_RESTRICTIONS: HeavyRestriction[] = [
  {
    id: "rst-1",
    label: "Ponte baixa (< 3,8 m)",
    reason: "Evitar com contentor High Cube, Munck elevado ou Lowbed alto.",
    kind: "low_bridge",
    symbol: "↕️",
    point: { lat: -8.839, lng: 13.249 },
  },
  {
    id: "rst-2",
    label: "Restrição a pesados (07h–20h)",
    reason: "Circulação restrita a camiões > 10 t em horário de ponta.",
    kind: "heavy_ban",
    symbol: "⛔",
    point: { lat: -8.818, lng: 13.235 },
  },
  {
    id: "rst-3",
    label: "Via estreita / curva apertada",
    reason: "Dificuldade de manobra para semi-reboques de 40 pés.",
    kind: "narrow_road",
    symbol: "↔️",
    point: { lat: -8.943, lng: 13.192 },
  },
  {
    id: "rst-4",
    label: "Troço degradado (recomendado 4x4)",
    reason: "Piso irregular em época de chuvas; atenção à carga frágil.",
    kind: "four_by_four",
    symbol: "🛞",
    point: { lat: -8.985, lng: 13.304 },
  },
];

export const LUANDA_DRIVER_POIS: DriverPoi[] = [
  {
    id: "poi-1",
    label: "Posto de Combustível — Viana",
    zone: "Viana",
    kind: "fuel",
    symbol: "⛽",
    point: { lat: -8.905, lng: 13.356 },
  },
  {
    id: "poi-2",
    label: "Parque Seguro de Camiões — ZEE",
    zone: "Viana",
    kind: "truck_park",
    symbol: "🅿️",
    point: { lat: -8.918, lng: 13.388 },
  },
  {
    id: "poi-3",
    label: "Oficina & Borracharia Pesados — Cacuaco",
    zone: "Cacuaco",
    kind: "workshop",
    symbol: "🔧",
    point: { lat: -8.798, lng: 13.356 },
  },
  {
    id: "poi-4",
    label: "Balança / Controlo de Carga — EN230",
    zone: "Viana",
    kind: "scale",
    symbol: "⚖️",
    point: { lat: -8.888, lng: 13.329 },
  },
  {
    id: "poi-5",
    label: "Posto de Combustível — Talatona",
    zone: "Talatona",
    kind: "fuel",
    symbol: "⛽",
    point: { lat: -8.916, lng: 13.184 },
  },
  {
    id: "poi-6",
    label: "Oficina Rápida — Benfica",
    zone: "Benfica",
    kind: "workshop",
    symbol: "🔧",
    point: { lat: -8.948, lng: 13.162 },
  },
];

export const LUANDA_DEMAND_HEATMAP: DemandHeatZone[] = [
  {
    id: "hm-1",
    label: "Porto de Luanda (Procura Alta)",
    intensity: "high",
    radiusMeters: 2600,
    point: { lat: -8.802, lng: 13.246 },
    requestsPerHour: 14,
  },
  {
    id: "hm-2",
    label: "Zona Industrial de Viana (Procura Alta)",
    intensity: "high",
    radiusMeters: 3400,
    point: { lat: -8.898, lng: 13.368 },
    requestsPerHour: 19,
  },
  {
    id: "hm-3",
    label: "Talatona / Belas (Procura Média)",
    intensity: "medium",
    radiusMeters: 2500,
    point: { lat: -8.915, lng: 13.192 },
    requestsPerHour: 9,
  },
  {
    id: "hm-4",
    label: "Kilamba (Procura Média)",
    intensity: "medium",
    radiusMeters: 2400,
    point: { lat: -8.996, lng: 13.268 },
    requestsPerHour: 7,
  },
  {
    id: "hm-5",
    label: "Cacuaco (Procura Média)",
    intensity: "medium",
    radiusMeters: 2200,
    point: { lat: -8.784, lng: 13.374 },
    requestsPerHour: 6,
  },
];
