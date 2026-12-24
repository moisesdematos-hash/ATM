import { describe, expect, it } from "vitest";
import {
  matchTransportersForBooking,
  type DispatchCandidate,
} from "@/modules/dispatch/engine";
import { LUANDA_ZONE_PRESETS } from "@/modules/service-areas/schemas";

const CANDIDATES: DispatchCandidate[] = [
  {
    transporterId: "t-viana-ok",
    transporterName: "Transportes Viana Express",
    isOnline: true,
    isVerified: true,
    rating: 4.9,
    supportsMultiStop: true,
    currentLocation: LUANDA_ZONE_PRESETS.Viana!,
    vehicleId: "v-1",
    vehicleCategorySlug: "general-cargo",
    maxWeightKg: 12000,
    serviceAreas: [
      {
        id: "sa-1",
        transporterId: "t-viana-ok",
        name: "Viana & Kilamba",
        province: "Luanda",
        municipalities: ["Viana", "Belas"],
        center: LUANDA_ZONE_PRESETS.Viana!,
        maxRadiusKm: 25,
        vehicleCategorySlugs: ["general-cargo"],
        acceptedCorridors: [],
        schedules: [],
        isTemporarilySuspended: false,
        isActive: true,
      },
    ],
  },
  {
    transporterId: "t-small-area",
    transporterName: "Cargas Cacuaco",
    isOnline: true,
    isVerified: true,
    rating: 4.8,
    supportsMultiStop: true,
    currentLocation: LUANDA_ZONE_PRESETS.Cacuaco!,
    vehicleId: "v-2",
    vehicleCategorySlug: "general-cargo",
    maxWeightKg: 10000,
    serviceAreas: [
      {
        id: "sa-2",
        transporterId: "t-small-area",
        name: "Apenas Cacuaco",
        province: "Luanda",
        municipalities: ["Cacuaco"],
        center: LUANDA_ZONE_PRESETS.Cacuaco!,
        maxRadiusKm: 5,
        vehicleCategorySlugs: ["general-cargo"],
        acceptedCorridors: [],
        schedules: [],
        isTemporarilySuspended: false,
        isActive: true,
      },
    ],
  },
  {
    transporterId: "t-unverified",
    transporterName: "Pendente Docs",
    isOnline: true,
    isVerified: false,
    rating: 5.0,
    supportsMultiStop: true,
    currentLocation: LUANDA_ZONE_PRESETS.Viana!,
    vehicleId: "v-3",
    vehicleCategorySlug: "general-cargo",
    maxWeightKg: 15000,
    serviceAreas: [],
  },
];

describe("Fase 8 — Dispatch & Matching Engine (Integração)", () => {
  it("envia oferta normal apenas a transportadores compatíveis com área e explica o motivo", () => {
    const result = matchTransportersForBooking(CANDIDATES, {
      bookingId: "b-100",
      pickup: LUANDA_ZONE_PRESETS.Viana!,
      waypoints: [LUANDA_ZONE_PRESETS.Cazenga!],
      destination: LUANDA_ZONE_PRESETS.Kilamba!,
      vehicleCategorySlug: "general-cargo",
      requiredWeightKg: 5000,
      isMultiStop: true,
    });

    expect(result.eligibleOffers.length).toBe(1);
    expect(result.eligibleOffers[0]?.transporterId).toBe("t-viana-ok");
    expect(result.eligibleOffers[0]?.matchReasons.length).toBeGreaterThanOrEqual(4);
    expect(result.voluntaryExtensionCandidates.some((c) => c.transporterId === "t-small-area")).toBe(true);
    expect(result.excluded.some((c) => c.reasonCode === "unverified_documents")).toBe(true);
    expect(result.customerNotice).toBeNull();
  });

  it("informa o cliente quando não há cobertura normal e oferece alternativa voluntária", () => {
    const result = matchTransportersForBooking([CANDIDATES[1]!], {
      bookingId: "b-101",
      pickup: LUANDA_ZONE_PRESETS.Viana!,
      destination: LUANDA_ZONE_PRESETS.Benfica!,
      vehicleCategorySlug: "general-cargo",
      requiredWeightKg: 2000,
      isMultiStop: false,
    });

    expect(result.eligibleOffers.length).toBe(0);
    expect(result.voluntaryExtensionCandidates.length).toBe(1);
    expect(result.customerNotice).toContain("extensão voluntária");
  });
});
