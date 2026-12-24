import {
  calculateDistanceKm,
  evaluateRouteCompatibility,
} from "@/modules/geofencing/engine";
import type { GeoPoint, ServiceArea } from "@/modules/service-areas/schemas";

export interface DispatchCandidate {
  transporterId: string;
  transporterName: string;
  isOnline: boolean;
  isVerified: boolean;
  rating: number;
  supportsMultiStop: boolean;
  currentLocation: GeoPoint;
  vehicleId: string;
  vehicleCategorySlug: string;
  maxWeightKg: number;
  serviceAreas: ServiceArea[];
}

export interface DispatchRequest {
  bookingId: string;
  pickup: GeoPoint;
  waypoints?: GeoPoint[];
  destination: GeoPoint;
  vehicleCategorySlug: string;
  requiredWeightKg: number;
  isMultiStop: boolean;
  corridorCode?: string;
  atIsoTime?: string;
}

export interface MatchedTransporter {
  transporterId: string;
  transporterName: string;
  vehicleId: string;
  matchScore: number;
  distanceToPickupKm: number;
  matchReasons: string[];
  matchedAreaName: string;
  offerType: "normal_compatible";
}

export interface ExcludedTransporter {
  transporterId: string;
  transporterName: string;
  reasonCode: string;
  explanation: string;
  eligibleForVoluntaryExtension: boolean;
}

export interface DispatchResult {
  bookingId: string;
  eligibleOffers: MatchedTransporter[];
  voluntaryExtensionCandidates: ExcludedTransporter[];
  excluded: ExcludedTransporter[];
  customerNotice: string | null;
}

/**
 * Dispatch & Matching Engine (determinístico, explicável e auditável).
 * Nenhum transportador recebe oferta normal fora da sua área de serviço declarada.
 */
export function matchTransportersForBooking(
  candidates: readonly DispatchCandidate[],
  request: DispatchRequest
): DispatchResult {
  const eligibleOffers: MatchedTransporter[] = [];
  const voluntaryExtensionCandidates: ExcludedTransporter[] = [];
  const excluded: ExcludedTransporter[] = [];

  for (const candidate of candidates) {
    // 1. Documentação verificada
    if (!candidate.isVerified) {
      excluded.push({
        transporterId: candidate.transporterId,
        transporterName: candidate.transporterName,
        reasonCode: "unverified_documents",
        explanation: "Documentação do transportador pendente ou não verificada.",
        eligibleForVoluntaryExtension: false,
      });
      continue;
    }

    // 2. Disponibilidade
    if (!candidate.isOnline) {
      excluded.push({
        transporterId: candidate.transporterId,
        transporterName: candidate.transporterName,
        reasonCode: "offline",
        explanation: "Transportador indisponível/offline.",
        eligibleForVoluntaryExtension: false,
      });
      continue;
    }

    // 3. Categoria de veículo
    if (candidate.vehicleCategorySlug !== request.vehicleCategorySlug) {
      excluded.push({
        transporterId: candidate.transporterId,
        transporterName: candidate.transporterName,
        reasonCode: "vehicle_mismatch",
        explanation: `Categoria "${candidate.vehicleCategorySlug}" incompatível com "${request.vehicleCategorySlug}".`,
        eligibleForVoluntaryExtension: false,
      });
      continue;
    }

    // 4. Capacidade técnica
    if (candidate.maxWeightKg < request.requiredWeightKg) {
      excluded.push({
        transporterId: candidate.transporterId,
        transporterName: candidate.transporterName,
        reasonCode: "insufficient_capacity",
        explanation: `Capacidade (${candidate.maxWeightKg} kg) inferior à carga (${request.requiredWeightKg} kg).`,
        eligibleForVoluntaryExtension: false,
      });
      continue;
    }

    // 5. Aptidão multidestino
    if (request.isMultiStop && !candidate.supportsMultiStop) {
      excluded.push({
        transporterId: candidate.transporterId,
        transporterName: candidate.transporterName,
        reasonCode: "no_multi_stop_support",
        explanation: "O transportador/veículo não aceita entregas multidestino.",
        eligibleForVoluntaryExtension: false,
      });
      continue;
    }

    // 6. Compatibilidade geográfica completa (recolha + waypoints + destino)
    const geo = evaluateRouteCompatibility(candidate.serviceAreas, {
      pickup: request.pickup,
      waypoints: request.waypoints,
      destination: request.destination,
      vehicleCategorySlug: request.vehicleCategorySlug,
      corridorCode: request.corridorCode,
      atIsoTime: request.atIsoTime,
    });

    if (!geo.eligible) {
      const entry: ExcludedTransporter = {
        transporterId: candidate.transporterId,
        transporterName: candidate.transporterName,
        reasonCode: geo.reasonCode,
        explanation: geo.explanation,
        eligibleForVoluntaryExtension:
          geo.reasonCode === "pickup_out_of_area" ||
          geo.reasonCode === "waypoint_out_of_area" ||
          geo.reasonCode === "destination_out_of_area",
      };
      excluded.push(entry);
      if (entry.eligibleForVoluntaryExtension) {
        voluntaryExtensionCandidates.push(entry);
      }
      continue;
    }

    // Score determinístico e transparente (máx. 100)
    const distanceToPickupKm = Number(
      calculateDistanceKm(candidate.currentLocation, request.pickup).toFixed(2)
    );
    const proximityScore = Math.max(0, 40 - distanceToPickupKm * 1.5);
    const ratingScore = Math.min(35, (candidate.rating / 5) * 35);
    const capacityFitScore = 25;
    const matchScore = Number((proximityScore + ratingScore + capacityFitScore).toFixed(1));

    eligibleOffers.push({
      transporterId: candidate.transporterId,
      transporterName: candidate.transporterName,
      vehicleId: candidate.vehicleId,
      matchScore,
      distanceToPickupKm,
      matchedAreaName: geo.matchedAreaName ?? "Área compatível",
      offerType: "normal_compatible",
      matchReasons: [
        `Rota 100% coberta pela área "${geo.matchedAreaName ?? "declarada"}".`,
        `Veículo compatível (${candidate.vehicleCategorySlug}) com capacidade de ${candidate.maxWeightKg} kg.`,
        `Proximidade à recolha: ${distanceToPickupKm} km.`,
        `Documentação verificada e avaliação ${candidate.rating.toFixed(1)}/5.0.`,
        ...(request.isMultiStop ? ["Apto para entregas multidestino."] : []),
      ],
    });
  }

  eligibleOffers.sort((a, b) => b.matchScore - a.matchScore);

  const customerNotice =
    eligibleOffers.length === 0
      ? voluntaryExtensionCandidates.length > 0
        ? "Não existem transportadores com cobertura normal nesta rota. Existem opções disponíveis mediante extensão voluntária explícita."
        : "Não existem transportadores disponíveis para esta rota e tipo de veículo neste momento."
      : null;

  return {
    bookingId: request.bookingId,
    eligibleOffers,
    voluntaryExtensionCandidates,
    excluded,
    customerNotice,
  };
}
