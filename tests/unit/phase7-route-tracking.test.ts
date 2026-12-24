import { describe, expect, it } from "vitest";
import { optimizeMultiStopRoute } from "@/modules/route-optimizer/engine";
import {
  checkRouteDeviation,
  checkStopArrival,
  isTrackingPermitted,
} from "@/modules/tracking/engine";
import { LUANDA_ZONE_PRESETS } from "@/modules/service-areas/schemas";

describe("Fase 7 — Route Optimizer", () => {
  it("sugere sequência optimizada sem alterar automaticamente a ordem aprovada", () => {
    const stops = [
      { id: "benfica", label: "Benfica", location: LUANDA_ZONE_PRESETS.Benfica! },
      { id: "cacuaco", label: "Cacuaco", location: LUANDA_ZONE_PRESETS.Cacuaco! },
      { id: "kilamba", label: "Kilamba", location: LUANDA_ZONE_PRESETS.Kilamba! },
      { id: "talatona", label: "Talatona", location: LUANDA_ZONE_PRESETS.Talatona! },
    ];

    const plan = optimizeMultiStopRoute({
      origin: LUANDA_ZONE_PRESETS.Viana!,
      stops,
    });

    expect(plan.requiresCustomerApproval).toBe(true);
    expect(plan.appliedAutomatically).toBe(false);
    expect(plan.originalStopIds).toEqual(["benfica", "cacuaco", "kilamba", "talatona"]);
    expect(plan.optimizedDistanceKm).toBeLessThanOrEqual(plan.originalDistanceKm);
    expect(plan.legs.length).toBe(4);
    expect(stops[0]?.id).toBe("benfica"); // Array original intacto
  });
});

describe("Fase 7 — GPS Tracking & Privacidade Operacional", () => {
  it("activa rastreamento apenas em estados activos da viagem", () => {
    expect(isTrackingPermitted("draft")).toBe(false);
    expect(isTrackingPermitted("cancelled")).toBe(false);
    expect(isTrackingPermitted("finalized")).toBe(false);

    expect(isTrackingPermitted("en_route_pickup")).toBe(true);
    expect(isTrackingPermitted("in_transit")).toBe(true);
    expect(isTrackingPermitted("en_route_next_stop")).toBe(true);
  });

  it("detecta chegada por geofence e desvios relevantes de rota", () => {
    const arrived = checkStopArrival({
      currentLocation: { lat: -8.9036, lng: 13.3747 },
      stopLocation: { lat: -8.9041, lng: 13.375 },
      geofenceRadiusMeters: 250,
    });
    expect(arrived.arrived).toBe(true);

    const notArrived = checkStopArrival({
      currentLocation: LUANDA_ZONE_PRESETS.Viana!,
      stopLocation: LUANDA_ZONE_PRESETS.Talatona!,
    });
    expect(notArrived.arrived).toBe(false);

    const deviation = checkRouteDeviation({
      currentLocation: LUANDA_ZONE_PRESETS.Benfica!,
      expectedPoint: LUANDA_ZONE_PRESETS.Viana!,
      maxDeviationMeters: 2000,
    });
    expect(deviation.isDeviated).toBe(true);
    expect(deviation.severity).toBe("critical");
  });
});
