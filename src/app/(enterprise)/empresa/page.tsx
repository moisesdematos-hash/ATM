import { PortalShell } from "@/components/portal-shell";
import { Building2, Layers, Repeat2, Users } from "lucide-react";
import { SUBSCRIPTION_PLANS } from "@/modules/subscriptions/plans";
import { formatAOA } from "@/shared/config/app";

const COST_CENTERS = [
  { code: "CC-VIANA-01", name: "Armazém Central Viana", budgetAoa: 4500000, activeRoutes: 6 },
  { code: "CC-TALATONA-02", name: "Distribuição Talatona / Benfica", budgetAoa: 2800000, activeRoutes: 4 },
  { code: "CC-PORTO-03", name: "Operações Porto de Luanda", budgetAoa: 6200000, activeRoutes: 3 },
];

export default function EnterprisePortalPage() {
  return (
    <PortalShell
      title="Portal Empresarial"
      subtitle="Gestão multi-conta, colaboradores, centros de custo, pedidos recorrentes e planos de subscrição em AOA."
      badge="Perfil: Empresarial"
      accentClass="bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300"
    >
      <div className="space-y-8">
        {/* KPIs empresariais */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Centros de Custo", value: "3", icon: Layers },
            { label: "Rotas Recorrentes", value: "13", icon: Repeat2 },
            { label: "Colaboradores Activos", value: "12", icon: Users },
            { label: "Subscrições B2B", value: "2 planos", icon: Building2 },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <Icon className="h-5 w-5 text-sky-600 dark:text-sky-400" />
                <p className="mt-3 text-2xl font-bold">{kpi.value}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
              </div>
            );
          })}
        </section>

        {/* Centros de Custo */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="font-semibold">Centros de Custo (Luanda)</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Estrutura de acompanhamento orçamental por unidade operacional.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-semibold">Código</th>
                  <th className="px-5 py-3 font-semibold">Unidade</th>
                  <th className="px-5 py-3 font-semibold">Rotas Recorrentes</th>
                  <th className="px-5 py-3 font-semibold">Orçamento Mensal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {COST_CENTERS.map((cc) => (
                  <tr key={cc.code}>
                    <td className="px-5 py-3 font-mono text-xs">{cc.code}</td>
                    <td className="px-5 py-3 font-medium">{cc.name}</td>
                    <td className="px-5 py-3">{cc.activeRoutes}</td>
                    <td className="px-5 py-3 font-semibold">{formatAOA(cc.budgetAoa)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Planos e Comissões Híbridas */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Planos de Subscrição e Comissões Híbridas</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SUBSCRIPTION_PLANS.map((plan) => (
              <div
                key={plan.code}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300">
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
                <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  {plan.features.map((f) => (
                    <li key={f}>• {f}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </PortalShell>
  );
}
