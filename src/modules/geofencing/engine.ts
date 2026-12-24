import type {
  GeoPoint,
  RouteCompatibilityResult,
  RouteEvaluationRequest,
  ServiceArea,
  VoluntaryExtensionOffer,
} from "@/modules/service-areas/schemas";

const EARTH_RADIUS_KM = 6371;

function toRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Distância geodésica Haversine em km (alinhada com ST_DWithin do PostGIS).
 */
export function calculateDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

function getLuandaDayAndTime(isoTime: string): { dayOfWeek: number; hhmm: string } {
  const date = new Date(isoTime);
  const dayStr = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Luanda",
    weekday: "short",
  }).format(date);
  const dayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const hhmm = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Luanda",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);

  return { dayOfWeek: dayMap[dayStr] ?? 0, hhmm };
}

function isWithinSchedules(area: ServiceArea, atIsoTime?: string): boolean {
  if (!area.schedules.length || !atIsoTime) return true;
  const { dayOfWeek, hhmm } = getLuandaDayAndTime(atIsoTime);
  const daySchedules = area.schedules.filter((s) => s.isActive && s.dayOfWeek === dayOfWeek);
  if (!daySchedules.length) return false;
  return daySchedules.some((s) => hhmm >= s.startTime && hhmm <= s.endTime);
}

/**
 * Avalia deterministicamente se TODA a rota (recolha, pontos intermédios e destino)
 * é compatível com pelo menos uma área de serviço activa do transportador.
 */
export function evaluateRouteCompatibility(
  areas: readonly ServiceArea[],
  request: RouteEvaluationRequest
): RouteCompatibilityResult {
  const activeAreas = areas.filter((a) => a.isActive);
  if (activeAreas.length === 0) {
    return {
      eligible: false,
      reasonCode: "no_active_area",
      explanation: "O transportador não possui áreas de serviço activas configuradas.",
      requiresVoluntaryExtension: true,
      outsidePoints: [request.pickup.label ?? "Recolha", request.destination.label ?? "Destino"],
    };
  }

  let bestFailure: RouteCompatibilityResult | null = null;

  for (const area of activeAreas) {
    if (area.isTemporarilySuspended) {
      bestFailure = {
        eligible: false,
        reasonCode: "area_suspended",
        explanation: `A área "${area.name}" encontra-se temporariamente suspensa.`,
        requiresVoluntaryExtension: true,
        outsidePoints: [],
      };
      continue;
    }

    if (!area.vehicleCategorySlugs.includes(request.vehicleCategorySlug)) {
      bestFailure = bestFailure ?? {
        eligible: false,
        reasonCode: "vehicle_not_covered",
        explanation: `A categoria "${request.vehicleCategorySlug}" não está habilitada na área "${area.name}".`,
        requiresVoluntaryExtension: true,
        outsidePoints: [],
      };
      continue;
    }

    if (
      request.corridorCode &&
      area.acceptedCorridors.length > 0 &&
      !area.acceptedCorridors.includes(request.corridorCode)
    ) {
      bestFailure = {
        eligible: false,
        reasonCode: "corridor_not_allowed",
        explanation: `O corredor "${request.corridorCode}" não consta nos corredores autorizados da área "${area.name}".`,
        requiresVoluntaryExtension: true,
        outsidePoints: [],
      };
      continue;
    }

    if (!isWithinSchedules(area, request.atIsoTime)) {
      bestFailure = {
        eligible: false,
        reasonCode: "outside_schedule",
        explanation: `Pedido fora do horário de disponibilidade declarado na área "${area.name}" (Africa/Luanda).`,
        requiresVoluntaryExtension: true,
        outsidePoints: [],
      };
      continue;
    }

    const pickupDist = calculateDistanceKm(area.center, request.pickup);
    const destDist = calculateDistanceKm(area.center, request.destination);
    const waypointChecks = (request.waypoints ?? []).map((wp) => ({
      point: wp,
      dist: calculateDistanceKm(area.center, wp),
    }));

    const outsideWaypoints = waypointChecks
      .filter((w) => w.dist > area.maxRadiusKm)
      .map((w) => w.point.label ?? "Paragem intermédia");

    const maxDist = Math.max(
      pickupDist,
      destDist,
      ...waypointChecks.map((w) => w.dist)
    );

    if (pickupDist > area.maxRadiusKm) {
      bestFailure = {
        eligible: false,
        reasonCode: "pickup_out_of_area",
        explanation: `Ponto de recolha a ${pickupDist.toFixed(1)} km do centro de "${area.name}" (raio máx.: ${area.maxRadiusKm} km).`,
        maxDistanceFromCenterKm: Number(maxDist.toFixed(2)),
        requiresVoluntaryExtension: true,
        outsidePoints: [request.pickup.label ?? "Recolha"],
      };
      continue;
    }

    if (outsideWaypoints.length > 0) {
      bestFailure = {
        eligible: false,
        reasonCode: "waypoint_out_of_area",
        explanation: `Ponto(s) intermédio(s) fora do raio de "${area.name}": ${outsideWaypoints.join(", ")}.`,
        maxDistanceFromCenterKm: Number(maxDist.toFixed(2)),
        requiresVoluntaryExtension: true,
        outsidePoints: outsideWaypoints,
      };
      continue;
    }

    if (destDist > area.maxRadiusKm) {
      bestFailure = {
        eligible: false,
        reasonCode: "destination_out_of_area",
        explanation: `Destino a ${destDist.toFixed(1)} km do centro de "${area.name}" (raio máx.: ${area.maxRadiusKm} km).`,
        maxDistanceFromCenterKm: Number(maxDist.toFixed(2)),
        requiresVoluntaryExtension: true,
        outsidePoints: [request.destination.label ?? "Destino"],
      };
      continue;
    }

    // Rota 100% compatível com esta área de serviço
    return {
      eligible: true,
      reasonCode: "compatible",
      explanation: `Rota totalmente coberta pela área "${area.name}" (máx. ${maxDist.toFixed(1)} km de ${area.maxRadiusKm} km).`,
      matchedAreaId: area.id,
      matchedAreaName: area.name,
      maxDistanceFromCenterKm: Number(maxDist.toFixed(2)),
      requiresVoluntaryExtension: false,
      outsidePoints: [],
    };
  }

  return (
    bestFailure ?? {
      eligible: false,
      reasonCode: "no_active_area",
      explanation: "Nenhuma área de serviço compatível encontrada.",
      requiresVoluntaryExtension: true,
      outsidePoints: [],
    }
  );
}

/**
 * Constrói uma proposta explícita de extensão voluntária de área.
 * Nunca altera automaticamente as áreas permanentes do transportador.
 */
export function buildVoluntaryExtensionOffer(params: {
  currentAreas: readonly ServiceArea[];
  pickup: GeoPoint;
  destination: GeoPoint;
  offeredPriceAoa: number;
  relocationRatePerKmAoa?: number;
  specialConditions?: string[];
}): VoluntaryExtensionOffer {
  const totalDistanceKm = Number(
    calculateDistanceKm(params.pickup, params.destination).toFixed(2)
  );
  const nearestAreaDist = params.currentAreas.length
    ? Math.min(
        ...params.currentAreas.map((a) => calculateDistanceKm(a.center, params.pickup))
      )
    : 0;
  const relocationRate = params.relocationRatePerKmAoa ?? 1200;

  return {
    serviceAreaSnapshotIds: params.currentAreas.map((a) => a.id),
    pickupLabel: params.pickup.label ?? params.pickup.municipality ?? "Recolha",
    destinationLabel:
      params.destination.label ?? params.destination.municipality ?? "Destino",
    totalDistanceKm,
    estimatedDurationMin: Math.max(20, Math.round(totalDistanceKm * 2.5)),
    offeredPriceAoa: params.offeredPriceAoa,
    estimatedRelocationCostAoa: Math.round(nearestAreaDist * relocationRate),
    specialConditions:
      params.specialConditions ?? [
        "Aceitação voluntária pontual — não penaliza recusa.",
        "Não altera automaticamente As Minhas Áreas de Serviço.",
      ],
    requiresExplicitAcceptance: true,
    modifiesPermanentArea: false,
  };
}
