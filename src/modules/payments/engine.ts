import {
  getPlanByCode,
  type SubscriptionPlanCode,
} from "@/modules/subscriptions/plans";

export type PaymentMethodStub =
  | "multicaixa_express_stub"
  | "bank_transfer_stub"
  | "enterprise_invoice_stub";

export interface CommissionBreakdown {
  currency: "AOA";
  grossAmountAoa: number;
  commissionRate: number;
  commissionAmountAoa: number;
  netTransporterAmountAoa: number;
  ruleSource: string;
}

/**
 * Garante reconciliação exacta: bruto = comissão + líquido (zero diferença).
 */
export function calculateHybridCommission(params: {
  grossAmountAoa: number;
  subscriptionPlanCode: SubscriptionPlanCode;
  isEnterpriseContract?: boolean;
}): CommissionBreakdown {
  if (params.grossAmountAoa < 0) {
    throw new Error("O valor bruto do pagamento não pode ser negativo.");
  }

  const gross = Math.round(params.grossAmountAoa);
  const plan = getPlanByCode(params.subscriptionPlanCode);
  const rate = params.isEnterpriseContract
    ? Math.min(plan.commissionRate, 0.1)
    : plan.commissionRate;

  const commissionAmountAoa = Math.round(gross * rate);
  const netTransporterAmountAoa = gross - commissionAmountAoa;

  return {
    currency: "AOA",
    grossAmountAoa: gross,
    commissionRate: rate,
    commissionAmountAoa,
    netTransporterAmountAoa,
    ruleSource: params.isEnterpriseContract
      ? `enterprise_contract:${plan.code}`
      : `subscription:${plan.code}`,
  };
}

/**
 * Valida que o valor cobrado corresponde exactamente ao preço confirmado e bloqueado.
 */
export function assertPaymentMatchesLockedPrice(params: {
  lockedPriceAoa: number;
  paymentAmountAoa: number;
}): { valid: boolean; differenceAoa: number } {
  const differenceAoa = Math.round(params.paymentAmountAoa) - Math.round(params.lockedPriceAoa);
  return {
    valid: differenceAoa === 0,
    differenceAoa,
  };
}
