import { LUANDA_ZONE_PRESETS } from "@/modules/service-areas/schemas";
import { assessDelayRisk, predictZoneDemand } from "@/modules/ai-gateway/engine";
import { calculateHybridCommission } from "@/modules/payments/engine";
import { INITIAL_INCENTIVE_CAMPAIGNS } from "@/modules/incentives/engine";
import { checkRouteDeviation } from "@/modules/tracking/engine";
import { formatAOA } from "@/shared/config/app";
import type { SubscriptionPlanCode } from "@/modules/subscriptions/plans";

export interface LiveVehicleGps {
  vehicleId: string;
  plate: string;
  transporter: string;
  category: string;
  bookingCode: string;
  status: string;
  zone: string;
  lat: number;
  lng: number;
  deviated: boolean;
}

export interface LiveOrderSummary {
  code: string;
  customer: string;
  route: string;
  stopsResolved: number;
  stopsTotal: number;
  status: string;
  grossAmountAoa: number;
  planCode: SubscriptionPlanCode;
  commissionAoa: number;
  netTransporterAoa: number;
  reconciled: boolean;
}

export interface LiveOperationsSnapshot {
  generatedAt: string;
  luandaHour: number;
  isWeekday: boolean;
  orders: LiveOrderSummary[];
  fleetGps: LiveVehicleGps[];
  financeSummary: {
    currency: "AOA";
    totalGrossAoa: number;
    totalCommissionAoa: number;
    totalNetAoa: number;
    isReconciled: boolean;
    paymentAdapters: string[];
  };
  predictiveAlerts: Array<{
    zone: string;
    demandLevel: string;
    delayRiskLevel: string;
    delayRiskScore: number;
    recommendation: string;
  }>;
  activeIncentivesCount: number;
}

function getLuandaClock(): { hour: number; isWeekday: boolean } {
  const now = new Date();
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Luanda",
      hour: "2-digit",
      hour12: false,
    }).format(now)
  );
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Luanda",
    weekday: "short",
  }).format(now);
  return {
    hour: Number.isNaN(hour) ? 10 : hour,
    isWeekday: weekday !== "Sat" && weekday !== "Sun",
  };
}

/**
 * Constrói o snapshot operacional em tempo real usado pelo Assistente CargaAO
 * (consola admin, GPS de frota, análise preditiva e reconciliação financeira).
 * Nota: dados de demonstração estruturados prontos para substituição pelas queries
 * autenticadas do Supabase quando um administrador iniciar sessão.
 */
export function buildLiveOperationsSnapshot(): LiveOperationsSnapshot {
  const { hour, isWeekday } = getLuandaClock();

  const rawOrders = [
    {
      code: "CAO-2026-0420",
      customer: "Distribuidora Viana Lda",
      route: "Viana → Talatona → Benfica → Kilamba → Cacuaco",
      stopsResolved: 3,
      stopsTotal: 4,
      status: "partial_delivery",
      grossAmountAoa: 185000,
      planCode: "transporter_pro" as SubscriptionPlanCode,
    },
    {
      code: "CAO-2026-0421",
      customer: "Importadora Porto Luanda",
      route: "Porto de Luanda → Viana (Contentor 40 pés)",
      stopsResolved: 1,
      stopsTotal: 1,
      status: "completed",
      grossAmountAoa: 234000,
      planCode: "fleet_business" as SubscriptionPlanCode,
    },
    {
      code: "CAO-2026-0422",
      customer: "Construtora Sul",
      route: "Talatona → Kilamba (MUNCK)",
      stopsResolved: 1,
      stopsTotal: 2,
      status: "in_transit",
      grossAmountAoa: 210000,
      planCode: "free" as SubscriptionPlanCode,
    },
  ];

  const orders: LiveOrderSummary[] = rawOrders.map((o) => {
    const c = calculateHybridCommission({
      grossAmountAoa: o.grossAmountAoa,
      subscriptionPlanCode: o.planCode,
    });
    return {
      code: o.code,
      customer: o.customer,
      route: o.route,
      stopsResolved: o.stopsResolved,
      stopsTotal: o.stopsTotal,
      status: o.status,
      grossAmountAoa: c.grossAmountAoa,
      planCode: o.planCode,
      commissionAoa: c.commissionAmountAoa,
      netTransporterAoa: c.netTransporterAmountAoa,
      reconciled: c.commissionAmountAoa + c.netTransporterAmountAoa === c.grossAmountAoa,
    };
  });

  const totalGrossAoa = orders.reduce((acc, o) => acc + o.grossAmountAoa, 0);
  const totalCommissionAoa = orders.reduce((acc, o) => acc + o.commissionAoa, 0);
  const totalNetAoa = orders.reduce((acc, o) => acc + o.netTransporterAoa, 0);

  const fleetGps: LiveVehicleGps[] = [
    {
      vehicleId: "veh-01",
      plate: "LD-45-89-AB",
      transporter: "Transportes Viana Express",
      category: "Camião de carga geral",
      bookingCode: "CAO-2026-0420",
      status: "en_route_next_stop",
      zone: "Kilamba",
      lat: LUANDA_ZONE_PRESETS.Kilamba!.lat,
      lng: LUANDA_ZONE_PRESETS.Kilamba!.lng,
      deviated: false,
    },
    {
      vehicleId: "veh-02",
      plate: "LD-72-14-CD",
      transporter: "Kwanza Heavy Lift Lda",
      category: "Camião porta-contentores 40 pés",
      bookingCode: "CAO-2026-0421",
      status: "completed",
      zone: "Viana",
      lat: LUANDA_ZONE_PRESETS.Viana!.lat,
      lng: LUANDA_ZONE_PRESETS.Viana!.lng,
      deviated: false,
    },
    {
      vehicleId: "veh-03",
      plate: "LD-19-03-EF",
      transporter: "Frota Cazenga Lda",
      category: "MUNCK",
      bookingCode: "CAO-2026-0422",
      status: "in_transit",
      zone: "Benfica",
      lat: LUANDA_ZONE_PRESETS.Benfica!.lat,
      lng: LUANDA_ZONE_PRESETS.Benfica!.lng,
      deviated: checkRouteDeviation({
        currentLocation: LUANDA_ZONE_PRESETS.Benfica!,
        expectedPoint: LUANDA_ZONE_PRESETS.Talatona!,
        maxDeviationMeters: 4000,
      }).isDeviated,
    },
  ];

  const predictiveAlerts = ["Viana", "Talatona", "Porto de Luanda", "Kilamba"].map((zone) => {
    const presetKey = zone === "Porto de Luanda" ? "Luanda" : zone;
    const demand = predictZoneDemand({
      zone: presetKey,
      hourLuanda: hour,
      isWeekday,
    });
    const delay = assessDelayRisk({
      distanceKm: zone === "Viana" ? 38 : 22,
      stopsCount: zone === "Viana" ? 4 : 2,
      hourLuanda: hour,
      hasHeavyEquipment: zone === "Porto de Luanda",
    });
    return {
      zone,
      demandLevel: demand.demandLevel,
      delayRiskLevel: delay.riskLevel,
      delayRiskScore: delay.riskScore,
      recommendation: demand.recommendedFleetAction,
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    luandaHour: hour,
    isWeekday,
    orders,
    fleetGps,
    financeSummary: {
      currency: "AOA",
      totalGrossAoa,
      totalCommissionAoa,
      totalNetAoa,
      isReconciled: totalGrossAoa === totalCommissionAoa + totalNetAoa,
      paymentAdapters: [
        "multicaixa_express_stub",
        "bank_transfer_stub",
        "enterprise_invoice_stub",
      ],
    },
    predictiveAlerts,
    activeIncentivesCount: INITIAL_INCENTIVE_CAMPAIGNS.filter((c) => c.isActive).length,
  };
}

export function formatSnapshotForPrompt(snap: LiveOperationsSnapshot): string {
  const orderLines = snap.orders
    .map(
      (o) =>
        `  - ${o.code} (${o.customer}): ${o.route} | ${o.stopsResolved}/${o.stopsTotal} paragens | estado=${o.status} | bruto=${formatAOA(
          o.grossAmountAoa
        )} | comissão=${formatAOA(o.commissionAoa)} | líquido=${formatAOA(o.netTransporterAoa)}`
    )
    .join("\n");

  const gpsLines = snap.fleetGps
    .map(
      (v) =>
        `  - ${v.plate} (${v.transporter}, ${v.category}): zona=${v.zone} (${v.lat.toFixed(
          4
        )}, ${v.lng.toFixed(4)}) | estado=${v.status} | desvio=${v.deviated ? "SIM" : "NÃO"}`
    )
    .join("\n");

  const alertLines = snap.predictiveAlerts
    .map(
      (a) =>
        `  - ${a.zone}: procura=${a.demandLevel}, risco_atraso=${a.delayRiskLevel} (${a.delayRiskScore}/100)`
    )
    .join("\n");

  return [
    `SNAPSHOT OPERACIONAL (Africa/Luanda ${String(snap.luandaHour).padStart(2, "0")}:00):`,
    `- Pedidos activos:\n${orderLines}`,
    `- GPS em tempo real da frota:\n${gpsLines}`,
    `- Análise preditiva:\n${alertLines}`,
    `- Financeiro reconciliado: bruto=${formatAOA(
      snap.financeSummary.totalGrossAoa
    )}, comissões=${formatAOA(snap.financeSummary.totalCommissionAoa)}, líquido=${formatAOA(
      snap.financeSummary.totalNetAoa
    )}, reconciliado=${snap.financeSummary.isReconciled ? "SIM" : "NÃO"}`,
    `- Campanhas de incentivo activas: ${snap.activeIncentivesCount}`,
    `- Guardrails: alterações de preço confirmado, penalizações automáticas e cobranças reais exigem aprovação humana explícita.`,
  ].join("\n");
}
