export type SubscriptionPlanCode =
  | "free"
  | "transporter_pro"
  | "fleet_business"
  | "enterprise_custom";

export interface SubscriptionPlan {
  code: SubscriptionPlanCode;
  name: string;
  target: "transporter" | "enterprise";
  priceMonthlyAoa: number;
  commissionRate: number;
  features: string[];
}

export const SUBSCRIPTION_PLANS: readonly SubscriptionPlan[] = [
  {
    code: "free",
    name: "Base (Pay-per-Trip)",
    target: "transporter",
    priceMonthlyAoa: 0,
    commissionRate: 0.12,
    features: [
      "As Minhas Áreas de Serviço",
      "Penalty Protection Engine",
      "Comissão padrão de 12% por viagem concluída",
    ],
  },
  {
    code: "transporter_pro",
    name: "Transportador Pro",
    target: "transporter",
    priceMonthlyAoa: 25000,
    commissionRate: 0.08,
    features: [
      "Comissão reduzida para 8%",
      "Prioridade em ofertas compatíveis",
      "Relatórios financeiros mensais",
    ],
  },
  {
    code: "fleet_business",
    name: "Frota Empresarial",
    target: "enterprise",
    priceMonthlyAoa: 75000,
    commissionRate: 0.07,
    features: [
      "Gestão multi-veículo e colaboradores",
      "Comissão reduzida para 7%",
      "Facturação consolidada em AOA",
    ],
  },
  {
    code: "enterprise_custom",
    name: "Enterprise / Logística Dedicada",
    target: "enterprise",
    priceMonthlyAoa: 180000,
    commissionRate: 0.05,
    features: [
      "Centros de custo e pedidos recorrentes",
      "Acesso a relatórios avançados",
      "SLA e suporte operacional dedicado",
    ],
  },
] as const;

export function getPlanByCode(code: SubscriptionPlanCode): SubscriptionPlan {
  const found = SUBSCRIPTION_PLANS.find((p) => p.code === code);
  if (!found) {
    throw new Error(`Plano de subscrição inválido: ${code}`);
  }
  return found;
}
