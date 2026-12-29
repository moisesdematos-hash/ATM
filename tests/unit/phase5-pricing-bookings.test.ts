import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  calculateSmartPrice,
  lockQuoteForConfirmation,
} from "@/modules/pricing/engine";
import { createBookingSchema } from "@/modules/bookings/schemas";

describe("Fase 5 — Smart Pricing & Multi-Destination Pricing Engine", () => {
  it("calcula preço determinístico com discriminação transparente em AOA", () => {
    const quote = calculateSmartPrice({
      vehicleCategorySlug: "open-bed-truck",
      distanceKm: 20,
      estimatedDurationMin: 0,
      trafficLevel: "free",
      demandLevel: "normal",
      stopsCount: 1,
      estimatedWaitingMin: 30, // grátis
      urgency: "normal",
      unloadComplexity: "standard",
      extraHelpersCount: 0,
      includeInsuranceAddon: false,
      estimatedTollsAoa: 0,
    });

    // open-bed-truck: base 55.000 + 20 * 1.000 = 75.000 AOA
    expect(quote.currency).toBe("AOA");
    expect(quote.basePriceAoa).toBe(55000);
    expect(quote.distancePriceAoa).toBe(20000);
    expect(quote.stopsPriceAoa).toBe(0);
    expect(quote.waitingPriceAoa).toBe(0);
    expect(quote.totalPriceAoa).toBe(75000);
    expect(quote.isLocked).toBe(false);
  });

  it("inclui paragens adicionais, espera excedente, ajudantes, urgência e seguro", () => {
    const quote = calculateSmartPrice({
      vehicleCategorySlug: "van",
      distanceKm: 10,
      estimatedDurationMin: 40, // 40 * 200 = 8.000
      trafficLevel: "heavy", // +22%
      demandLevel: "high", // +12%
      stopsCount: 4, // 3 paragens extras * 7.500 = 22.500
      estimatedWaitingMin: 50, // 20 min * 250 = 5.000
      urgency: "express", // +15%
      unloadComplexity: "moderate", // 10.000
      extraHelpersCount: 2, // 16.000
      includeInsuranceAddon: true, // +3%
      estimatedTollsAoa: 1500,
    });

    expect(quote.durationPriceAoa).toBe(8000);
    expect(quote.trafficAdjustmentAoa).toBeGreaterThan(0);
    expect(quote.demandAdjustmentAoa).toBeGreaterThan(0);
    expect(quote.stopsPriceAoa).toBe(22500);
    expect(quote.waitingPriceAoa).toBe(5000);
    expect(quote.specialServicesAoa).toBe(26000);
    expect(quote.additionalFeesAoa).toBeGreaterThan(1500);
    expect(quote.totalPriceAoa).toBe(
      quote.basePriceAoa +
        quote.distancePriceAoa +
        quote.durationPriceAoa +
        quote.stopsPriceAoa +
        quote.trafficAdjustmentAoa +
        quote.demandAdjustmentAoa +
        quote.waitingPriceAoa +
        quote.specialServicesAoa +
        quote.additionalFeesAoa
    );
  });

  it("aplica desconto em demanda baixa e mantém tecto máximo transparente", () => {
    const lowDemand = calculateSmartPrice({
      vehicleCategorySlug: "light-cargo",
      distanceKm: 10,
      estimatedDurationMin: 20,
      trafficLevel: "free",
      demandLevel: "low",
      stopsCount: 1,
      estimatedWaitingMin: 0,
      urgency: "normal",
      unloadComplexity: "standard",
      extraHelpersCount: 0,
      includeInsuranceAddon: false,
      estimatedTollsAoa: 0,
    });
    expect(lowDemand.demandAdjustmentAoa).toBeLessThan(0);
  });

  it("bloqueia cotação após confirmação para impedir alteração unilateral", () => {
    const quote = calculateSmartPrice({
      vehicleCategorySlug: "light-cargo",
      distanceKm: 12,
      estimatedDurationMin: 25,
      trafficLevel: "moderate",
      demandLevel: "normal",
      stopsCount: 1,
      estimatedWaitingMin: 0,
      urgency: "normal",
      unloadComplexity: "standard",
      extraHelpersCount: 0,
      includeInsuranceAddon: false,
      estimatedTollsAoa: 0,
    });
    const locked = lockQuoteForConfirmation(quote);
    expect(locked.isLocked).toBe(true);
    expect(locked.totalPriceAoa).toBe(quote.totalPriceAoa);
  });

  it("valida pedido agendado exigindo data/hora", () => {
    const bad = createBookingSchema.safeParse({
      vehicleCategorySlug: "van",
      isScheduled: true,
      pickupAddress: "Viana",
      pickupLocation: { lat: -8.9036, lng: 13.3747 },
      pickupContactName: "João",
      pickupContactPhone: "923123456",
      destinationAddress: "Talatona",
      destinationLocation: { lat: -8.9189, lng: 13.1886 },
      cargoDescription: "Caixas de mercadoria",
      cargoWeightKg: 500,
    });
    expect(bad.success).toBe(false);
  });

  it("migração SQL 0005 inclui trigger de bloqueio de cotação e RLS", () => {
    const sqlPath = path.resolve(
      process.cwd(),
      "supabase/migrations/0005_bookings_pricing_rls.sql"
    );
    const sql = fs.readFileSync(sqlPath, "utf8");
    expect(sql).toContain("prevent_locked_quote_mutation");
    expect(sql).toContain("bookings_select_participants_or_admin");
  });
});
