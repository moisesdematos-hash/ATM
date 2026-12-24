import { z } from "zod";

export const geoPointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  label: z.string().optional(),
  municipality: z.string().optional(),
  province: z.string().optional(),
});

export type GeoPoint = z.infer<typeof geoPointSchema>;

export const serviceAreaScheduleSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6), // 0 = Domingo, 6 = Sábado
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Formato HH:MM"),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, "Formato HH:MM"),
  isActive: z.boolean().default(true),
});

export const serviceAreaSchema = z.object({
  id: z.string().min(1),
  transporterId: z.string().min(1),
  name: z.string().min(3, "Indique um nome para a área"),
  province: z.string().min(2).default("Luanda"),
  municipalities: z.array(z.string()).min(1, "Seleccione pelo menos um município"),
  commune: z.string().optional(),
  locality: z.string().optional(),
  neighborhood: z.string().optional(),
  center: geoPointSchema,
  maxRadiusKm: z.number().positive("O raio máximo deve ser positivo").max(1500),
  vehicleCategorySlugs: z.array(z.string()).min(1, "Seleccione pelo menos uma categoria"),
  acceptedCorridors: z.array(z.string()).default([]),
  schedules: z.array(serviceAreaScheduleSchema).default([]),
  isTemporarilySuspended: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export type ServiceArea = z.infer<typeof serviceAreaSchema>;

export interface RouteEvaluationRequest {
  pickup: GeoPoint;
  waypoints?: GeoPoint[];
  destination: GeoPoint;
  vehicleCategorySlug: string;
  corridorCode?: string;
  atIsoTime?: string; // Para validação de horário no fuso Africa/Luanda
}

export interface RouteCompatibilityResult {
  eligible: boolean;
  reasonCode:
    | "compatible"
    | "no_active_area"
    | "area_suspended"
    | "vehicle_not_covered"
    | "corridor_not_allowed"
    | "outside_schedule"
    | "pickup_out_of_area"
    | "waypoint_out_of_area"
    | "destination_out_of_area";
  explanation: string;
  matchedAreaId?: string;
  matchedAreaName?: string;
  maxDistanceFromCenterKm?: number;
  requiresVoluntaryExtension: boolean;
  outsidePoints: string[];
}

export interface VoluntaryExtensionOffer {
  serviceAreaSnapshotIds: string[];
  pickupLabel: string;
  destinationLabel: string;
  totalDistanceKm: number;
  estimatedDurationMin: number;
  offeredPriceAoa: number;
  estimatedRelocationCostAoa: number;
  specialConditions: string[];
  requiresExplicitAcceptance: true;
  modifiesPermanentArea: false;
}

// Coordenadas de referência de zonas/municípios de Luanda
export const LUANDA_ZONE_PRESETS: Record<string, GeoPoint> = {
  Viana: { lat: -8.9036, lng: 13.3747, label: "Viana", municipality: "Viana", province: "Luanda" },
  Talatona: { lat: -8.9189, lng: 13.1886, label: "Talatona", municipality: "Talatona", province: "Luanda" },
  Benfica: { lat: -8.9583, lng: 13.1517, label: "Benfica", municipality: "Talatona", province: "Luanda" },
  Kilamba: { lat: -9.0005, lng: 13.2747, label: "Kilamba", municipality: "Belas", province: "Luanda" },
  Cacuaco: { lat: -8.7764, lng: 13.3719, label: "Cacuaco", municipality: "Cacuaco", province: "Luanda" },
  Luanda: { lat: -8.839, lng: 13.2894, label: "Centro / Porto de Luanda", municipality: "Luanda", province: "Luanda" },
  Cazenga: { lat: -8.838, lng: 13.337, label: "Cazenga", municipality: "Cazenga", province: "Luanda" },
};

export const LUANDA_CORRIDORS = [
  "Porto de Luanda ↔ Viana",
  "Viana ↔ Kilamba",
  "Talatona ↔ Benfica ↔ Kilamba",
  "Cacuaco ↔ Viana",
  "Luanda ↔ Catete (Icolo e Bengo)",
] as const;
