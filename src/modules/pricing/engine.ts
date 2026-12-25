import { z } from "zod";
import { findCategoryBySlug } from "@/modules/vehicles/catalog";

export const PRICING_RULES_VERSION = "v2.0-luanda-dynamic-aoa";

export const TRAFFIC_LEVELS = ["free", "moderate", "heavy", "severe"] as const;
export type TrafficLevel = (typeof TRAFFIC_LEVELS)[number];

export const DEMAND_LEVELS = ["low", "normal", "high", "peak"] as const;
export type DemandLevel = (typeof DEMAND_LEVELS)[number];

export const TRAFFIC_LABELS: Record<TrafficLevel, string> = {
  free: "Livre (0%)",
  moderate: "Moderado (+10%)",
  heavy: "Engarrafamento intenso (+22%)",
  severe: "Congestionamento severo (+35%)",
};

export const DEMAND_LABELS: Record<DemandLevel, string> = {
  low: "Baixa (-5%)",
  normal: "Normal (0%)",
  high: "Elevada (+12%)",
  peak: "Pico (+25%)",
};

export const pricingInputSchema = z.object({
  vehicleCategorySlug: z.string().min(1),
  distanceKm: z.number().min(0.1, "A distância deve ser superior a 0 km").max(5000),
  estimatedDurationMin: z.number().min(0).max(2880).default(0),
  trafficLevel: z.enum(TRAFFIC_LEVELS).default("free"),
  demandLevel: z.enum(DEMAND_LEVELS).default("normal"),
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
  estimatedDurationMin: number;
  trafficLevel: TrafficLevel;
  demandLevel: DemandLevel;
  stopsCount: number;
  basePriceAoa: number;
  distancePriceAoa: number;
  durationPriceAoa: number;
  trafficAdjustmentAoa: number;
  demandAdjustmentAoa: number;
  stopsPriceAoa: number;
  waitingPriceAoa: number;
  specialServicesAoa: number;
  additionalFeesAoa: number;
  totalPriceAoa: number;
  breakdown: PricingLineItem[];
  isLocked: boolean;
  calculatedAt: string;
}

const TRAFFIC_MULTIPLIER: Record<TrafficLevel, number> = {
  free: 0,
  moderate: 0.1,
  heavy: 0.22,
  severe: 0.35,
};

// Tecto máximo de procura (+25%) para evitar preços abusivos
const DEMAND_MULTIPLIER: Record<DemandLevel, number> = {
  low: -0.05,
  normal: 0,
  high: 0.12,
  peak: 0.25,
};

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

const DURATION_RATE_PER_MINUTE_AOA = 200;
const WAITING_FREE_MINUTES = 30;
const WAITING_RATE_PER_MINUTE_AOA = 250;
const HELPER_RATE_AOA = 8000;
const INSURANCE_ADDON_RATE = 0.03;

/**
 * Smart Pricing Engine v2 (determinístico, transparente e limitado em AOA).
 * Considera explicitamente:
 * - Tarifa base do veículo
 * - Distância (km)
 * - Tempo estimado de viagem (min)
 * - Engarrafamento / trânsito (com multiplicador auditável)
 * - Demanda da zona (com desconto em baixa procura e tecto máximo +25%)
 * - Paragens adicionais, espera, serviços especiais, urgência, seguro e portagens.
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
  const durationPriceAoa = Math.round(input.estimatedDurationMin * DURATION_RATE_PER_MINUTE_AOA);
  const stopsPriceAoa = Math.round(extraStops * category.pricePerStopAoa);
  const waitingPriceAoa = Math.round(billableWaitingMin * WAITING_RATE_PER_MINUTE_AOA);

  const helpersFee = input.extraHelpersCount * HELPER_RATE_AOA;
  const unloadFee = UNLOAD_FEE_AOA[input.unloadComplexity];
  const specialServicesAoa = Math.round(helpersFee + unloadFee);

  // Base operacional usada para factores de trânsito, demanda, urgência e seguro
  const operationalBase =
    basePriceAoa + distancePriceAoa + durationPriceAoa + stopsPriceAoa;

  const trafficAdjustmentAoa = Math.round(
    operationalBase * TRAFFIC_MULTIPLIER[input.trafficLevel]
  );
  const demandAdjustmentAoa = Math.round(
    operationalBase * DEMAND_MULTIPLIER[input.demandLevel]
  );

  const subtotalBeforeFees =
    operationalBase +
    trafficAdjustmentAoa +
    demandAdjustmentAoa +
    waitingPriceAoa +
    specialServicesAoa;

  const urgencyFee = Math.round(subtotalBeforeFees * URGENCY_MULTIPLIER[input.urgency]);
  const insuranceFee = input.includeInsuranceAddon
    ? Math.round(subtotalBeforeFees * INSURANCE_ADDON_RATE)
    : 0;
  const tollsFee = Math.round(input.estimatedTollsAoa);
  const additionalFeesAoa = urgencyFee + insuranceFee + tollsFee;

  const totalPriceAoa = Math.max(0, subtotalBeforeFees + additionalFeesAoa);

  const breakdown: PricingLineItem[] = [
    { code: "base", label: `Tarifa base (${category.name})`, amountAoa: basePriceAoa },
    { code: "distance", label: `Distância (${input.distanceKm.toFixed(1)} km)`, amountAoa: distancePriceAoa },
  ];

  if (durationPriceAoa > 0) {
    breakdown.push({
      code: "duration",
      label: `Tempo de viagem (${input.estimatedDurationMin} min)`,
      amountAoa: durationPriceAoa,
    });
  }
  if (extraStops > 0) {
    breakdown.push({
      code: "extra_stops",
      label: `Paragens adicionais (${extraStops})`,
      amountAoa: stopsPriceAoa,
    });
  }
  if (trafficAdjustmentAoa !== 0) {
    breakdown.push({
      code: "traffic",
      label: `Engarrafamento — ${TRAFFIC_LABELS[input.trafficLevel]}`,
      amountAoa: trafficAdjustmentAoa,
    });
  }
  if (demandAdjustmentAoa !== 0) {
    breakdown.push({
      code: "demand",
      label: `Demanda — ${DEMAND_LABELS[input.demandLevel]}`,
      amountAoa: demandAdjustmentAoa,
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
    estimatedDurationMin: input.estimatedDurationMin,
    trafficLevel: input.trafficLevel,
    demandLevel: input.demandLevel,
    stopsCount: input.stopsCount,
    basePriceAoa,
    distancePriceAoa,
    durationPriceAoa,
    trafficAdjustmentAoa,
    demandAdjustmentAoa,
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
 * Previne alterações unilaterais mesmo se o trânsito ou a demanda subirem depois.
 */
export function lockQuoteForConfirmation(quote: PricingQuote): PricingQuote {
  return {
    ...quote,
    isLocked: true,
  };
}
