"use client";

import { useState } from "react";
import { Building2, Layers, Plus, Repeat2, Users } from "lucide-react";
import {
  SUBSCRIPTION_PLANS,
  type SubscriptionPlanCode,
} from "@/modules/subscriptions/plans";
import { calculateHybridCommission } from "@/modules/payments/engine";
import { formatAOA } from "@/shared/config/app";

interface CostCenter {
  code: string;
  name: string;
  budgetAoa: number;
  activeRoutes: number;
}

interface RecurringRoute {
  id: string;
  name: string;
  schedule: string;
  vehicle: string;
  active: boolean;
}

export function EnterpriseOperationsConsole() {
  const [costCenters, setCostCenters] = useState<CostCenter[]>([
    { code: "CC-VIANA-01", name: "Armazém Central Viana", budgetAoa: 4500000, activeRoutes: 6 },
    { code: "CC-TALATONA-02", name: "Distribuição Talatona / Benfica", budgetAoa: 2800000, activeRoutes: 4 },
    { code: "CC-PORTO-03", name: "Operações Porto de Luanda", budgetAoa: 6200000, activeRoutes: 3 },
  ]);
  const [routes, setRoutes] = useState<RecurringRoute[]>([
    { id: "rr-1", name: "Viana → Talatona → Benfica → Kilamba", schedule: "Seg / Qua / Sex · 07:30", vehicle: "Camião de carga geral", active: true },
    { id: "rr-2", name: "Porto de Luanda → Viana (20/40 pés)", schedule: "Ter / Qui · 08:00", vehicle: "Camião porta-contentores 40 pés", active: true },
    { id: "rr-3", name: "Viana → Cacuaco (Reabastecimento)", schedule: "Sáb · 09:00", vehicle: "Furgão", active: false },
  ]);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanCode>("fleet_business");
  const [ccName, setCcName] = useState("");
  const [ccBudget, setCcBudget] = useState("1500000");

  const sampleMonthlySpend = costCenters.reduce((a, c) => a + c.budgetAoa, 0);
  const commissionSim = calculateHybridCommission({
    grossAmountAoa: sampleMonthlySpend,
    subscriptionPlanCode: selectedPlan,
    isEnterpriseContract: true,
  });

  function addCostCenter(e: React.FormEvent) {
    e.preventDefault();
    if (!ccName.trim()) return;
    setCostCenters((prev) => [
      ...prev,
      {
        code: `CC-LU-${String(prev.length + 1).padStart(2, "0")}`,
        name: ccName.trim(),
        budgetAoa: Math.max(100000, Number(ccBudget) || 1000000),
        activeRoutes: 0,
      },
    ]);
    setCcName("");
  }

  function toggleRoute(id: string) {
    setRoutes((prev) =>
      prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r))
    );
  }

  return (
    <div className="space-y-8">
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <Layers className="h-5 w-5 text-sky-600" />
          <p className="mt-3 text-2xl font-bold">{costCenters.length}</p>
          <p className="text-xs text-slate-500">Centros de Custo</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <Repeat2 className="h-5 w-5 text-sky-600" />
          <p className="mt-3 text-2xl font-bold">{routes.filter((r) => r.active).length}</p>
          <p className="text-xs text-slate-500">Rotas Recorrentes Activas</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <Users className="h-5 w-5 text-sky-600" />
          <p className="mt-3 text-2xl font-bold">12</p>
          <p className="text-xs text-slate-500">Colaboradores Activos</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <Building2 className="h-5 w-5 text-emerald-600" />
          <p className="mt-3 text-2xl font-bold">{(commissionSim.commissionRate * 100).toFixed(0)}%</p>
          <p className="text-xs text-slate-500">Taxa Comissão Activa</p>
        </div>
      </section>

      {/* Centros de Custo interactivos */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-semibold">Centros de Custo (Luanda)</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 uppercase text-slate-500 dark:bg-slate-950/60">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Código</th>
                <th className="px-4 py-2.5 font-semibold">Unidade</th>
                <th className="px-4 py-2.5 font-semibold">Rotas</th>
                <th className="px-4 py-2.5 font-semibold">Orçamento Mensal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {costCenters.map((cc) => (
                <tr key={cc.code}>
                  <td className="px-4 py-2.5 font-mono">{cc.code}</td>
                  <td className="px-4 py-2.5 font-medium">{cc.name}</td>
                  <td className="px-4 py-2.5">{cc.activeRoutes}</td>
                  <td className="px-4 py-2.5 font-semibold">{formatAOA(cc.budgetAoa)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form onSubmit={addCostCenter} className="mt-4 grid gap-2 sm:grid-cols-3">
          <input
            value={ccName}
            onChange={(e) => setCcName(e.target.value)}
            placeholder="Novo centro de custo (ex.: Armazém Kilamba)"
            className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
          />
          <input
            type="number"
            value={ccBudget}
            onChange={(e) => setCcBudget(e.target.value)}
            placeholder="Orçamento mensal (AOA)"
            className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Adicionar centro
          </button>
        </form>
      </section>

      {/* Rotas recorrentes */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-semibold">Pedidos e Rotas Recorrentes</h2>
        <div className="mt-3 space-y-2">
          {routes.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
            >
              <div>
                <p className="font-semibold">{r.name}</p>
                <p className="text-slate-500">
                  {r.schedule} • {r.vehicle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleRoute(r.id)}
                className={`rounded-full px-3 py-1 font-semibold ${
                  r.active
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                }`}
              >
                {r.active ? "Activa" : "Pausada"}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Planos com simulação ao vivo */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">Planos de Subscrição e Simulação de Comissão</h2>
            <p className="text-xs text-slate-500">
              Volume orçamentado: <strong>{formatAOA(sampleMonthlySpend)}</strong> → Comissão est.:{" "}
              <strong>{formatAOA(commissionSim.commissionAmountAoa)}</strong> • Líquido frota:{" "}
              <strong>{formatAOA(commissionSim.netTransporterAmountAoa)}</strong>
            </p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SUBSCRIPTION_PLANS.map((plan) => {
            const active = selectedPlan === plan.code;
            return (
              <button
                type="button"
                key={plan.code}
                onClick={() => setSelectedPlan(plan.code)}
                className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition ${
                  active
                    ? "border-sky-500 bg-sky-50/50 ring-1 ring-sky-500 dark:bg-sky-500/10"
                    : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
                }`}
              >
                <div>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {plan.target === "enterprise" ? "Empresarial" : "Transportador"}
                  </span>
                  <h3 className="mt-2 font-semibold">{plan.name}</h3>
                  <p className="mt-1 text-xl font-extrabold text-orange-600">
                    {plan.priceMonthlyAoa === 0 ? "Grátis" : `${formatAOA(plan.priceMonthlyAoa)}/mês`}
                  </p>
                  <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    Comissão: {(plan.commissionRate * 100).toFixed(0)}%
                  </p>
                </div>
                <ul className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  {plan.features.map((f) => (
                    <li key={f}>• {f}</li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
