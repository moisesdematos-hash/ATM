import type { BookingStatus } from "@/shared/domain/booking-lifecycle";

export type IncentiveAudience = "transporter" | "customer" | "enterprise";

export interface IncentiveCampaign {
  code: string;
  title: string;
  audience: IncentiveAudience;
  description: string;
  rewardType: "fixed_aoa" | "commission_discount" | "cashback_percent";
  rewardValue: number; // AOA ou taxa (ex.: 0.05)
  targetCount: number;
  maxBudgetAoa: number;
  spentAoa: number;
  isActive: boolean;
}

export const INITIAL_INCENTIVE_CAMPAIGNS: readonly IncentiveCampaign[] = [
  {
    code: "launch_10_trips",
    title: "Bónus de Lançamento (10 viagens)",
    audience: "transporter",
    description: "Comissão reduzida para 5% nas primeiras 10 viagens finalizadas com POD.",
    rewardType: "commission_discount",
    rewardValue: 0.05,
    targetCount: 10,
    maxBudgetAoa: 5000000,
    spentAoa: 1250000,
    isActive: true,
  },
  {
    code: "weekly_streak_10",
    title: "Missão Semanal de Fiabilidade",
    audience: "transporter",
    description: "Conclua 10 entregas semanais sem incidentes injustificados.",
    rewardType: "fixed_aoa",
    rewardValue: 15000,
    targetCount: 10,
    maxBudgetAoa: 3000000,
    spentAoa: 450000,
    isActive: true,
  },
  {
    code: "voluntary_extension_bonus",
    title: "Bónus de Extensão Voluntária",
    audience: "transporter",
    description: "Crédito extra ao aceitar voluntariamente viagens fora da sua área habitual.",
    rewardType: "fixed_aoa",
    rewardValue: 8000,
    targetCount: 1,
    maxBudgetAoa: 2000000,
    spentAoa: 320000,
    isActive: true,
  },
  {
    code: "referral_fleet",
    title: "Indicação de Frota / Motorista",
    audience: "transporter",
    description: "Convide um transportador que conclua 5 viagens verificadas.",
    rewardType: "fixed_aoa",
    rewardValue: 20000,
    targetCount: 5,
    maxBudgetAoa: 2500000,
    spentAoa: 400000,
    isActive: true,
  },
  {
    code: "first_trip_welcome",
    title: "Boas-Vindas (1.ª Entrega)",
    audience: "customer",
    description: "Crédito de 10.000 AOA na primeira viagem concluída em Luanda.",
    rewardType: "fixed_aoa",
    rewardValue: 10000,
    targetCount: 1,
    maxBudgetAoa: 2000000,
    spentAoa: 280000,
    isActive: true,
  },
  {
    code: "b2b_volume_cashback",
    title: "Cashback Empresarial (Volume)",
    audience: "enterprise",
    description: "Empresas com 25+ viagens/mês recebem 3% de crédito AOA.",
    rewardType: "cashback_percent",
    rewardValue: 0.03,
    targetCount: 25,
    maxBudgetAoa: 6000000,
    spentAoa: 900000,
    isActive: true,
  },
] as const;

export interface IncentiveEvaluationInput {
  campaign: IncentiveCampaign;
  bookingStatus: BookingStatus;
  hasValidPod: boolean;
  isPaymentReconciled: boolean;
  completedCount: number;
  grossAmountAoa?: number;
}

export interface IncentiveEvaluationResult {
  eligible: boolean;
  awardAmountAoa: number;
  reason: string;
}

/**
 * Avaliação determinística e anti-fraude de incentivos:
 * - Exige viagem finalizada + POD válido + pagamento reconciliado.
 * - Nunca ultrapassa o tecto orçamental da campanha.
 */
export function evaluateIncentiveEligibility(
  input: IncentiveEvaluationInput
): IncentiveEvaluationResult {
  const { campaign } = input;

  if (!campaign.isActive) {
    return { eligible: false, awardAmountAoa: 0, reason: "Campanha pausada." };
  }
  if (input.bookingStatus !== "finalized") {
    return {
      eligible: false,
      awardAmountAoa: 0,
      reason: "O incentivo só é libertado após a viagem estar finalizada.",
    };
  }
  if (!input.hasValidPod) {
    return {
      eligible: false,
      awardAmountAoa: 0,
      reason: "Anti-fraude: falta comprovativo individual de entrega (POD) válido.",
    };
  }
  if (!input.isPaymentReconciled) {
    return {
      eligible: false,
      awardAmountAoa: 0,
      reason: "Anti-fraude: pagamento ainda não reconciliado.",
    };
  }
  if (input.completedCount < campaign.targetCount) {
    return {
      eligible: false,
      awardAmountAoa: 0,
      reason: `Meta ainda não atingida (${input.completedCount}/${campaign.targetCount}).`,
    };
  }

  const remainingBudget = Math.max(0, campaign.maxBudgetAoa - campaign.spentAoa);
  let award = 0;

  if (campaign.rewardType === "fixed_aoa") {
    award = campaign.rewardValue;
  } else if (campaign.rewardType === "cashback_percent") {
    award = Math.round((input.grossAmountAoa ?? 0) * campaign.rewardValue);
  } else {
    // commission_discount: diferença entre comissão padrão 12% e taxa promocional
    const discountRate = Math.max(0, 0.12 - campaign.rewardValue);
    award = Math.round((input.grossAmountAoa ?? 0) * discountRate);
  }

  if (award > remainingBudget) {
    return {
      eligible: false,
      awardAmountAoa: 0,
      reason: "Tecto orçamental da campanha esgotado.",
    };
  }

  return {
    eligible: true,
    awardAmountAoa: award,
    reason: `Incentivo aprovado para "${campaign.title}" (POD e pagamento verificados).`,
  };
}
