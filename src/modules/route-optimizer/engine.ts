import { calculateDistanceKm } from "@/modules/geofencing/engine";
import type { GeoPoint } from "@/modules/service-areas/schemas";

export interface RouteStopInput {
  id: string;
  label: string;
  location: GeoPoint;
  weightKg?: number;
  windowStart?: string;
  windowEnd?: string;
}

export interface OptimizedRoutePlan {
  provider: "heuristic-luanda-v1";
  originalStopIds: string[];
  suggestedStopIds: string[];
  originalDistanceKm: number;
  optimizedDistanceKm: number;
  distanceSavedKm: number;
  estimatedDurationMin: number;
  estimatedTollsAoa: number;
  requiresCustomerApproval: true;
  appliedAutomatically: false;
  legs: Array<{
    fromLabel: string;
    toLabel: string;
    distanceKm: number;
    durationMin: number;
  }>;
}

const ROAD_FACTOR_LUANDA = 1.25;
const AVG_SPEED_KMH = 28; // Velocidade média urbana realista em Luanda

function calculatePathDistanceKm(origin: GeoPoint, stops: readonly RouteStopInput[]): number {
  let total = 0;
  let current = origin;
  for (const stop of stops) {
    total += calculateDistanceKm(current, stop.location) * ROAD_FACTOR_LUANDA;
    current = stop.location;
  }
  return total;
}

/**
 * Route Optimizer (heurística Nearest-Neighbor determinística).
 * Nunca altera a lista original nem aplica a nova sequência sem aprovação do cliente.
 */
export function optimizeMultiStopRoute(params: {
  origin: GeoPoint;
  stops: readonly RouteStopInput[];
  estimatedTollPerLegAoa?: number;
}): OptimizedRoutePlan {
  const { origin, stops } = params;
  const originalStopIds = stops.map((s) => s.id);
  const originalDistanceKm = Number(calculatePathDistanceKm(origin, stops).toFixed(2));

  // Nearest-neighbor greedy suggestion
  const remaining = [...stops];
  const suggested: RouteStopInput[] = [];
  let current = origin;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i]!;
      const dist = calculateDistanceKm(current, candidate.location);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    const [picked] = remaining.splice(bestIdx, 1);
    if (picked) {
      suggested.push(picked);
      current = picked.location;
    }
  }

  const legs: OptimizedRoutePlan["legs"] = [];
  let cursor: GeoPoint = origin;
  let totalKm = 0;
  for (const stop of suggested) {
    const legKm = Number(
      (calculateDistanceKm(cursor, stop.location) * ROAD_FACTOR_LUANDA).toFixed(2)
    );
    const legMin = Math.max(8, Math.round((legKm / AVG_SPEED_KMH) * 60));
    legs.push({
      fromLabel: cursor.label ?? "Origem",
      toLabel: stop.label,
      distanceKm: legKm,
      durationMin: legMin,
    });
    totalKm += legKm;
    cursor = stop.location;
  }

  const optimizedDistanceKm = Number(totalKm.toFixed(2));
  const distanceSavedKm = Number(
    Math.max(0, originalDistanceKm - optimizedDistanceKm).toFixed(2)
  );
  const estimatedDurationMin = legs.reduce((acc, l) => acc + l.durationMin, 0);
  const estimatedTollsAoa =
    (params.estimatedTollPerLegAoa ?? 0) * Math.max(0, legs.length);

  return {
    provider: "heuristic-luanda-v1",
    originalStopIds,
    suggestedStopIds: suggested.map((s) => s.id),
    originalDistanceKm,
    optimizedDistanceKm,
    distanceSavedKm,
    estimatedDurationMin,
    estimatedTollsAoa,
    requiresCustomerApproval: true,
    appliedAutomatically: false,
    legs,
  };
}
