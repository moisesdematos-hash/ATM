import { PortalShell } from "@/components/portal-shell";
import { PLATFORM_MODULES } from "@/shared/config/modules";
import { VEHICLE_CATALOG } from "@/modules/vehicles/catalog";
import { BOOKING_STATUSES } from "@/shared/domain/booking-lifecycle";
import { SUBSCRIPTION_PLANS } from "@/modules/subscriptions/plans";

const DETERMINISTIC_RULES = [
  { engine: "Service Area Manager", rule: "Rotas (recolha + waypoints + destino) avaliadas deterministicamente contra áreas activas, raios, corredores e horários." },
  { engine: "Penalty Protection Engine", rule: "Recusas/não-respostas fora da cobertura ou por falha técnica são isentas (0 pontos). Casos duvidosos vão para revisão." },
  { engine: "Smart Pricing Engine", rule: "Preços calculados por fórmula auditável em AOA e bloqueados após confirmação do cliente." },
  { engine: "Dispatch & Matching Engine", rule: "Todas as atribuições e exclusões incluem explicação explícita (`matchReasons` / `reasonCode`)." },
];

export default function AdminPortalPage() {
  const implementedCount = PLATFORM_MODULES.filter((m) => m.status === "implemented").length;

  return (
    <PortalShell
      title="Painel Administrativo"
      subtitle="Supervisão operacional, validação documental, auditoria de penalizações e explicabilidade de decisões automáticas."
      badge="Perfil: Admin"
      accentClass="bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-300"
    >
      <div className="space-y-8">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-2xl font-bold">{implementedCount}/{PLATFORM_MODULES.length}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Módulos implementados</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-2xl font-bold">{VEHICLE_CATALOG.length}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Categorias de veículos</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-2xl font-bold">{BOOKING_STATUSES.length}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Estados do ciclo de vida</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-2xl font-bold">{SUBSCRIPTION_PLANS.length}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Planos de subscrição (AOA)</p>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-semibold">Governação e Explicabilidade de Decisões Automáticas</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {DETERMINISTIC_RULES.map((item) => (
              <div
                key={item.engine}
                className="rounded-xl border border-slate-200 p-4 text-xs dark:border-slate-800"
              >
                <p className="font-semibold text-violet-700 dark:text-violet-300">
                  {item.engine}
                </p>
                <p className="mt-1 text-slate-600 dark:text-slate-400">{item.rule}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Módulo</th>
                  <th className="px-4 py-3 font-semibold">Fase</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                  <th className="px-4 py-3 font-semibold">Descrição</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {PLATFORM_MODULES.map((mod) => (
                  <tr key={mod.id}>
                    <td className="px-4 py-3 font-medium">{mod.name}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      Fase {mod.phase}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          mod.status === "implemented"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                            : mod.status === "active_foundation"
                              ? "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {mod.status === "implemented"
                          ? "Implementado"
                          : mod.status === "active_foundation"
                            ? "Fundação activa"
                            : "Planeado"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                      {mod.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
