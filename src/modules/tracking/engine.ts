import { calculateDistanceKm } from "@/modules/geofencing/engine";
import type { GeoPoint } from "@/modules/service-areas/schemas";
import type { BookingStatus } from "@/shared/domain/booking-lifecycle";

const TRACKABLE_STATUSES = new Set<BookingStatus>([
  "en_route_pickup",
  "at_pickup",
  "cargo_picked_up",
  "in_transit",
  "en_route_next_stop",
  "partial_delivery",
]);

/**
 * Privacidade: o rastreamento operacional só é permitido durante estados activos
 * de execução de uma viagem contratada.
 */
export function isTrackingPermitted(status: BookingStatus): boolean {
  return TRACKABLE_STATUSES.has(status);
}

/**
 * Detecta se o transportador entrou no perímetro de chegada de uma paragem.
 */
export function checkStopArrival(params: {
  currentLocation: GeoPoint;
  stopLocation: GeoPoint;
  geofenceRadiusMeters?: number;
}): { arrived: boolean; distanceMeters: number } {
  const radius = params.geofenceRadiusMeters ?? 250;
  const distanceMeters = Math.round(
    calculateDistanceKm(params.currentLocation, params.stopLocation) * 1000
  );
  return {
    arrived: distanceMeters <= radius,
    distanceMeters,
  };
}

/**
 * Detecta desvio relevante relativamente ao ponto esperado/corredor actual.
 */
export function checkRouteDeviation(params: {
  currentLocation: GeoPoint;
  expectedPoint: GeoPoint;
  maxDeviationMeters?: number;
}): { isDeviated: boolean; deviationMeters: number; severity: "none" | "warning" | "critical" } {
  const threshold = params.maxDeviationMeters ?? 2000;
  const deviationMeters = Math.round(
    calculateDistanceKm(params.currentLocation, params.expectedPoint) * 1000
  );

  if (deviationMeters <= threshold) {
    return { isDeviated: false, deviationMeters, severity: "none" };
  }
  return {
    isDeviated: true,
    deviationMeters,
    severity: deviationMeters > threshold * 2.5 ? "critical" : "warning",
  };
}
