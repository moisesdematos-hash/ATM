export interface AIRecommendationMeta {
  advisoryOnly: true;
  canModifyLockedPrice: false;
  canOverrideGeofence: false;
  canAutoPenalize: false;
  modelVersion: string;
}

const AI_GUARDRAILS: AIRecommendationMeta = {
  advisoryOnly: true,
  canModifyLockedPrice: false,
  canOverrideGeofence: false,
  canAutoPenalize: false,
  modelVersion: "hybrid-rules-v1.0-luanda",
};

export interface DemandForecastResult {
  zone: string;
  hourLuanda: number;
  demandLevel: "low" | "moderate" | "high" | "peak";
  recommendedFleetAction: string;
  guardrails: AIRecommendationMeta;
}

/**
 * Previsão de procura para apoiar posicionamento de transportadores em Luanda.
 * Nunca altera preços confirmados nem obriga deslocações.
 */
export function predictZoneDemand(params: {
  zone: string;
  hourLuanda: number;
  isWeekday: boolean;
}): DemandForecastResult {
  const { zone, hourLuanda, isWeekday } = params;
  const isIndustrialZone = ["Viana", "Cacuaco", "Luanda"].includes(zone);
  const isMorningPeak = isWeekday && hourLuanda >= 7 && hourLuanda <= 10;
  const isAfternoonPeak = isWeekday && hourLuanda >= 14 && hourLuanda <= 17;

  let demandLevel: DemandForecastResult["demandLevel"] = "low";
  if (isIndustrialZone && (isMorningPeak || isAfternoonPeak)) {
    demandLevel = "peak";
  } else if (isMorningPeak || isAfternoonPeak) {
    demandLevel = "high";
  } else if (hourLuanda >= 6 && hourLuanda <= 19) {
    demandLevel = "moderate";
  }

  const actions: Record<DemandForecastResult["demandLevel"], string> = {
    peak: `Procura de pico prevista em ${zone}. Sugestão: aumentar disponibilidade voluntária de carga geral e contentores.`,
    high: `Procura elevada prevista em ${zone}. Sugestão: priorizar janelas de entrega multidestino.`,
    moderate: `Procura normal prevista em ${zone}. Manter cobertura habitual.`,
    low: `Procura reduzida prevista em ${zone}. Boa janela para manutenção ou reposicionamento.`,
  };

  return {
    zone,
    hourLuanda,
    demandLevel,
    recommendedFleetAction: actions[demandLevel],
    guardrails: AI_GUARDRAILS,
  };
}

export interface DelayRiskResult {
  riskLevel: "low" | "medium" | "high";
  riskScore: number; // 0..100
  factors: string[];
  guardrails: AIRecommendationMeta;
}

/**
 * Análise de risco de atraso para apoio ao despacho e comunicação ao cliente.
 */
export function assessDelayRisk(params: {
  distanceKm: number;
  stopsCount: number;
  hourLuanda: number;
  hasHeavyEquipment: boolean;
}): DelayRiskResult {
  let score = 0;
  const factors: string[] = [];

  if (params.distanceKm > 35) {
    score += 25;
    factors.push("Percurso longo (> 35 km).");
  }
  if (params.stopsCount >= 4) {
    score += 25;
    factors.push(`Operação multidestino com ${params.stopsCount} paragens.`);
  }
  if ((params.hourLuanda >= 7 && params.hourLuanda <= 9) || (params.hourLuanda >= 16 && params.hourLuanda <= 19)) {
    score += 30;
    factors.push("Hora de ponta de trânsito em Luanda.");
  }
  if (params.hasHeavyEquipment) {
    score += 20;
    factors.push("Operação com equipamento pesado (descarga mais complexa).");
  }

  const riskScore = Math.min(100, score);
  const riskLevel: DelayRiskResult["riskLevel"] =
    riskScore >= 60 ? "high" : riskScore >= 30 ? "medium" : "low";

  return {
    riskLevel,
    riskScore,
    factors: factors.length ? factors : ["Condições operacionais normais."],
    guardrails: AI_GUARDRAILS,
  };
}

export interface AnomalyDetectionResult {
  flaggedForHumanReview: boolean;
  alerts: string[];
  guardrails: AIRecommendationMeta;
}

/**
 * Detecção preventiva de anomalias/fraude.
 * Gera exclusivamente alertas para revisão humana — nunca penaliza automaticamente.
 */
export function detectBookingAnomaly(params: {
  declaredWeightKg: number;
  vehicleMaxWeightKg: number;
  quotedPriceAoa: number;
  expectedReferencePriceAoa: number;
  repeatedCancellations24h: number;
}): AnomalyDetectionResult {
  const alerts: string[] = [];

  if (params.declaredWeightKg > params.vehicleMaxWeightKg) {
    alerts.push("Peso declarado excede a capacidade máxima do veículo seleccionado.");
  }
  if (
    params.expectedReferencePriceAoa > 0 &&
    Math.abs(params.quotedPriceAoa - params.expectedReferencePriceAoa) /
      params.expectedReferencePriceAoa >
      0.45
  ) {
    alerts.push("Divergência superior a 45% entre o preço cotado e a referência do catálogo.");
  }
  if (params.repeatedCancellations24h >= 4) {
    alerts.push("Padrão anormal de cancelamentos repetidos nas últimas 24 horas.");
  }

  return {
    flaggedForHumanReview: alerts.length > 0,
    alerts,
    guardrails: AI_GUARDRAILS,
  };
}
