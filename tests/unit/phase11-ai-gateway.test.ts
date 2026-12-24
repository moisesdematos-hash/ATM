import { describe, expect, it } from "vitest";
import {
  assessDelayRisk,
  detectBookingAnomaly,
  predictZoneDemand,
} from "@/modules/ai-gateway/engine";

describe("Fase 11 — AI Logistics Gateway (Guardrails e Apoio)", () => {
  it("prevê procura sem violar guardrails (nunca altera preços, geofence ou penalizações)", () => {
    const forecast = predictZoneDemand({
      zone: "Viana",
      hourLuanda: 8,
      isWeekday: true,
    });
    expect(forecast.demandLevel).toBe("peak");
    expect(forecast.guardrails.advisoryOnly).toBe(true);
    expect(forecast.guardrails.canModifyLockedPrice).toBe(false);
    expect(forecast.guardrails.canOverrideGeofence).toBe(false);
    expect(forecast.guardrails.canAutoPenalize).toBe(false);
  });

  it("avalia risco de atraso considerando hora de ponta, distância e paragens", () => {
    const risk = assessDelayRisk({
      distanceKm: 42,
      stopsCount: 5,
      hourLuanda: 17,
      hasHeavyEquipment: true,
    });
    expect(risk.riskLevel).toBe("high");
    expect(risk.factors.length).toBeGreaterThanOrEqual(3);
  });

  it("sinaliza anomalias apenas para revisão humana", () => {
    const anomaly = detectBookingAnomaly({
      declaredWeightKg: 18000,
      vehicleMaxWeightKg: 12000,
      quotedPriceAoa: 20000,
      expectedReferencePriceAoa: 120000,
      repeatedCancellations24h: 5,
    });
    expect(anomaly.flaggedForHumanReview).toBe(true);
    expect(anomaly.alerts.length).toBe(3);
    expect(anomaly.guardrails.canAutoPenalize).toBe(false);
  });
});
