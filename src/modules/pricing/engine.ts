import { z } from "zod";
import { findCategoryBySlug } from "@/modules/vehicles/catalog";

export const PRICING_RULES_VERSION = "v1.0-luanda-aoa";

export const pricingInputSchema = z.object({
  vehicleCategorySlug: z.string().min(1),
  distanceKm: z.number().min(0.1, "A distância deve ser superior a 0 km").max(5000),
  stopsCount: z.number().int().min(1).max(50).default(1),
  estimatedWaitingMin: z.number().min(0).max(1440).default(0),
  weightKg: z.number().min(0).optional(),
  urgency: z.enum(["normal", "express", "urgent"]).default("normal"),
  unloadComplexity: z.enum(["standard", "moderate", "heavy"]).default("standard"),
  extraHelpersCount: z.number().int().min(0).max(10).default(0),
  includeInsuranceAddon: z.boolean().default(false),
  estimatedTollsAoa: z.number().min(0).default(0),
});

export type PricingInput = z.infer<typeof pricingInputSchema>;

export interface PricingLineItem {
  code: string;
  label: string;
  amountAoa: number;
}

export interface PricingQuote {
  currency: "AOA";
  rulesVersion: string;
  vehicleCategorySlug: string;
  vehicleCategoryName: string;
  distanceKm: number;
  stopsCount: number;
  basePriceAoa: number;
  distancePriceAoa: number;
  stopsPriceAoa: number;
  waitingPriceAoa: number;
  specialServicesAoa: number;
  additionalFeesAoa: number;
  totalPriceAoa: number;
  breakdown: PricingLineItem[];
  isLocked: boolean;
  calculatedAt: string;
}

const URGENCY_MULTIPLIER: Record<PricingInput["urgency"], number> = {
  normal: 0,
  express: 0.15,
  urgent: 0.3,
};

const UNLOAD_FEE_AOA: Record<PricingInput["unloadComplexity"], number> = {
  standard: 0,
  moderate: 10000,
  heavy: 25000,
};

const WAITING_FREE_MINUTES = 30;
const WAITING_RATE_PER_MINUTE_AOA = 250;
const HELPER_RATE_AOA = 8000;
const INSURANCE_ADDON_RATE = 0.03;

/**
 * Smart Pricing & Multi-Destination Pricing Engine (determinístico e auditável).
 * Fórmula: Base + Distância + Paragens adicionais + Tempo de espera +
 *          Serviços especiais + Custos adicionais (urgência, portagens, seguro).
 */
export function calculateSmartPrice(input: PricingInput): PricingQuote {
  const category = findCategoryBySlug(input.vehicleCategorySlug);
  if (!category) {
    throw new Error(`Categoria de veículo inválida: ${input.vehicleCategorySlug}`);
  }

  const extraStops = Math.max(0, input.stopsCount - 1);
  const billableWaitingMin = Math.max(0, input.estimatedWaitingMin - WAITING_FREE_MINUTES);

  const basePriceAoa = Math.round(category.basePriceAoa);
  const distancePriceAoa = Math.round(input.distanceKm * category.pricePerKmAoa);
  const stopsPriceAoa = Math.round(extraStops * category.pricePerStopAoa);
  const waitingPriceAoa = Math.round(billableWaitingMin * WAITING_RATE_PER_MINUTE_AOA);

  const helpersFee = input.extraHelpersCount * HELPER_RATE_AOA;
  const unloadFee = UNLOAD_FEE_AOA[input.unloadComplexity];
  const specialServicesAoa = Math.round(helpersFee + unloadFee);

  const subtotalBeforeFees =
    basePriceAoa + distancePriceAoa + stopsPriceAoa + waitingPriceAoa + specialServicesAoa;

  const urgencyFee = Math.round(subtotalBeforeFees * URGENCY_MULTIPLIER[input.urgency]);
  const insuranceFee = input.includeInsuranceAddon
    ? Math.round(subtotalBeforeFees * INSURANCE_ADDON_RATE)
    : 0;
  const tollsFee = Math.round(input.estimatedTollsAoa);
  const additionalFeesAoa = urgencyFee + insuranceFee + tollsFee;

  const totalPriceAoa = subtotalBeforeFees + additionalFeesAoa;

  const breakdown: PricingLineItem[] = [
    { code: "base", label: `Tarifa base (${category.name})`, amountAoa: basePriceAoa },
    { code: "distance", label: `Distância (${input.distanceKm.toFixed(1)} km)`, amountAoa: distancePriceAoa },
  ];

  if (extraStops > 0) {
    breakdown.push({
      code: "extra_stops",
      label: `Paragens adicionais (${extraStops})`,
      amountAoa: stopsPriceAoa,
    });
  }
  if (waitingPriceAoa > 0) {
    breakdown.push({
      code: "waiting",
      label: `Tempo de espera (${billableWaitingMin} min após 30 min grátis)`,
      amountAoa: waitingPriceAoa,
    });
  }
  if (helpersFee > 0) {
    breakdown.push({
      code: "helpers",
      label: `Ajudantes de carga/descarga (${input.extraHelpersCount})`,
      amountAoa: helpersFee,
    });
  }
  if (unloadFee > 0) {
    breakdown.push({
      code: "unload_complexity",
      label: `Complexidade de descarga (${input.unloadComplexity})`,
      amountAoa: unloadFee,
    });
  }
  if (urgencyFee > 0) {
    breakdown.push({
      code: "urgency",
      label: `Taxa de urgência (${input.urgency})`,
      amountAoa: urgencyFee,
    });
  }
  if (insuranceFee > 0) {
    breakdown.push({
      code: "insurance",
      label: "Seguro adicional de carga (3%)",
      amountAoa: insuranceFee,
    });
  }
  if (tollsFee > 0) {
    breakdown.push({
      code: "tolls",
      label: "Portagens estimadas",
      amountAoa: tollsFee,
    });
  }

  return {
    currency: "AOA",
    rulesVersion: PRICING_RULES_VERSION,
    vehicleCategorySlug: category.slug,
    vehicleCategoryName: category.name,
    distanceKm: Number(input.distanceKm.toFixed(2)),
    stopsCount: input.stopsCount,
    basePriceAoa,
    distancePriceAoa,
    stopsPriceAoa,
    waitingPriceAoa,
    specialServicesAoa,
    additionalFeesAoa,
    totalPriceAoa,
    breakdown,
    isLocked: false,
    calculatedAt: new Date().toISOString(),
  };
}

/**
 * Bloqueia uma cotação após confirmação do cliente.
 * Previne alterações unilaterais não autorizadas.
 */
export function lockQuoteForConfirmation(quote: PricingQuote): PricingQuote {
  return {
    ...quote,
    isLocked: true,
  };
}
