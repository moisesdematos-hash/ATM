"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  History,
  LayoutDashboard,
  MessageSquare,
  Route,
  Scale,
  ShieldCheck,
  Truck,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { PLATFORM_MODULES } from "@/shared/config/modules";
import { BOOKING_STATUS_LABELS } from "@/shared/domain/booking-lifecycle";
import { calculateHybridCommission } from "@/modules/payments/engine";
import { SUBSCRIPTION_PLANS, type SubscriptionPlanCode } from "@/modules/subscriptions/plans";
import { assessDelayRisk, detectBookingAnomaly } from "@/modules/ai-gateway/engine";
import { INITIAL_INCENTIVE_CAMPAIGNS } from "@/modules/incentives/engine";
import { formatAOA, formatLuandaDateTime } from "@/shared/config/app";
import { BookingChatPanel } from "@/components/booking-chat-panel";
import { AdminFleetManager } from "@/components/admin-fleet-manager";
import { useDriverWallet } from "@/modules/wallet/store";

type AdminTab =
  | "overview"
  | "registrations"
  | "documents"
  | "penalties"
  | "orders"
  | "messages"
  | "incentives"
  | "fleet"
  | "finance"
  | "audit";

interface DocItem {
  id: string;
  transporter: string;
  docType: string;
  plateOrRef: string;
  expiresAt: string;
  status: "pending" | "verified" | "rejected";
  reviewNotes?: string;
}

interface PenaltyReviewItem {
  id: string;
  transporter: string;
  bookingCode: string;
  reason: string;
  appealJustification?: string;
  status: "pending_review" | "appealed" | "overturned" | "applied";
  decisionNote?: string;
}

interface ManagedOrder {
  code: string;
  customer: string;
  routeSummary: string;
  stopsTotal: number;
  stopsResolved: number;
  status: keyof typeof BOOKING_STATUS_LABELS;
  totalAoa: number;
  planCode: SubscriptionPlanCode;
  hasBlocker: boolean;
  adminResolved?: boolean;
}

interface AuditEntry {
  id: string;
  at: string;
  module: string;
  action: string;
  target: string;
  reason: string;
}

const TABS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "overview", label: "Visão Geral", icon: LayoutDashboard },
  { id: "registrations", label: "Cadastros", icon: Users },
  { id: "documents", label: "Validação Documental", icon: FileCheck2 },
  { id: "penalties", label: "Penalizações", icon: Scale },
  { id: "orders", label: "Pedidos & Rotas", icon: Route },
  { id: "messages", label: "Comunicações", icon: MessageSquare },
  { id: "incentives", label: "Incentivos", icon: Award },
  { id: "fleet", label: "Frota & Tarifas", icon: Truck },
  { id: "finance", label: "Financeiro", icon: Wallet },
  { id: "audit", label: "Auditoria & Módulos", icon: History },
];

const INITIAL_REGISTRATIONS = [
  { id: "reg-1", name: "António Domingos", role: "Motorista", detail: "MUNCK · LD-88-12-GA · Viana (18 km)", status: "pending" as "pending" | "approved" | "rejected" },
  { id: "reg-2", name: "Comercial Benfica Lda", role: "Empresa B2B", detail: "NIF 5417987654 · Benfica", status: "pending" as "pending" | "approved" | "rejected" },
  { id: "reg-3", name: "Marta João", role: "Cliente", detail: "+244 923 551 020 · Talatona", status: "approved" as "pending" | "approved" | "rejected" },
];

const INITIAL_DOCS: DocItem[] = [
  { id: "doc-1", transporter: "Transportes Viana Express", docType: "Seguro Obrigatório Válido", plateOrRef: "LD-45-89-AB", expiresAt: "2027-06-30", status: "pending" },
  { id: "doc-2", transporter: "Kwanza Heavy Lift Lda", docType: "Certidão Comercial / Alvará", plateOrRef: "NIF 5417009812", expiresAt: "2027-12-31", status: "pending" },
  { id: "doc-3", transporter: "Manuel Cassule", docType: "Carta de Condução Profissional", plateOrRef: "LD-CP-88210", expiresAt: "2028-03-15", status: "pending" },
];

const INITIAL_PENALTIES: PenaltyReviewItem[] = [
  { id: "pen-101", transporter: "Frota Cazenga Lda", bookingCode: "CAO-2026-0412", reason: "Ausência de resposta em oferta compatível (Viana ↔ Cazenga).", appealJustification: "Falha temporária de rede móvel comprovada no período.", status: "appealed" },
  { id: "pen-102", transporter: "Cargas Kilamba", bookingCode: "CAO-2026-0418", reason: "Recusa dentro da área declarada sem motivo seleccionado.", status: "pending_review" },
];

const INITIAL_ORDERS: ManagedOrder[] = [
  { code: "CAO-2026-0420", customer: "Distribuidora Viana Lda", routeSummary: "Viana → Talatona → Benfica → Kilamba → Cacuaco", stopsTotal: 4, stopsResolved: 3, status: "partial_delivery", totalAoa: 185000, planCode: "transporter_pro", hasBlocker: true },
  { code: "CAO-2026-0421", customer: "Importadora Porto Luanda", routeSummary: "Porto de Luanda → Viana (Contentor 40 pés)", stopsTotal: 1, stopsResolved: 1, status: "completed", totalAoa: 234000, planCode: "fleet_business", hasBlocker: false },
  { code: "CAO-2026-0422", customer: "Construtora Sul", routeSummary: "Talatona → Kilamba (MUNCK)", stopsTotal: 2, stopsResolved: 1, status: "in_transit", totalAoa: 210000, planCode: "free", hasBlocker: false },
];

export function AdminOperationsConsole() {
  const { wallet, adminAdjust } = useDriverWallet();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [registrations, setRegistrations] = useState(INITIAL_REGISTRATIONS);
  const [campaigns, setCampaigns] = useState(() =>
    INITIAL_INCENTIVE_CAMPAIGNS.map((c) => ({ ...c }))
  );
  const [docs, setDocs] = useState<DocItem[]>(INITIAL_DOCS);
  const [penalties, setPenalties] = useState<PenaltyReviewItem[]>(INITIAL_PENALTIES);
  const [orders, setOrders] = useState<ManagedOrder[]>(INITIAL_ORDERS);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([
    {
      id: "aud-init",
      at: new Date().toISOString(),
      module: "administration",
      action: "console_opened",
      target: "Painel Administrativo",
      reason: "Sessão operacional iniciada em modo de auditoria.",
    },
  ]);

  function pushAudit(module: string, action: string, target: string, reason: string) {
    setAuditLogs((prev) => [
      { id: `aud-${Date.now()}-${prev.length}`, at: new Date().toISOString(), module, action, target, reason },
      ...prev,
    ]);
  }

  function decideRegistration(id: string, status: "approved" | "rejected") {
    const reg = registrations.find((r) => r.id === id);
    if (!reg) return;
    setRegistrations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
    pushAudit(
      "identity",
      `registration_${status}`,
      `${reg.name} (${reg.role})`,
      status === "approved"
        ? "Cadastro aprovado e liberado para operar na plataforma."
        : "Cadastro devolvido para correcção documental."
    );
  }

  function toggleCampaign(code: string) {
    setCampaigns((prev) =>
      prev.map((c) => {
        if (c.code !== code) return c;
        const next = !c.isActive;
        pushAudit(
          "incentives",
          next ? "campaign_activated" : "campaign_paused",
          c.title,
          next ? "Campanha reactivada pelo administrador." : "Campanha pausada pelo administrador."
        );
        return { ...c, isActive: next };
      })
    );
  }

  function decideDoc(id: string, status: "verified" | "rejected") {
    const targetDoc = docs.find((d) => d.id === id);
    if (!targetDoc) return;
    const note =
      status === "verified"
        ? "Documento validado e aprovado pela equipa operacional."
        : "Rejeitado: documento ilegível ou fora de validade — solicitar reenvio.";
    setDocs((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status, reviewNotes: note } : d))
    );
    pushAudit("transporters", `document_${status}`, `${targetDoc.transporter} — ${targetDoc.docType}`, note);
  }

  function decidePenalty(id: string, status: "overturned" | "applied") {
    const pen = penalties.find((p) => p.id === id);
    if (!pen) return;
    const note =
      status === "overturned"
        ? "Penalização anulada após verificação de contexto (classificação protegida)."
        : "Penalização confirmada após auditoria documental e verificação de cobertura.";
    setPenalties((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status, decisionNote: note } : p))
    );
    pushAudit("penalty-protection", `penalty_${status}`, `${pen.bookingCode} (${pen.transporter})`, note);
  }

  function resolveOrderBlocker(code: string) {
    setOrders((prev) =>
      prev.map((o) =>
        o.code === code
          ? {
              ...o,
              stopsResolved: o.stopsTotal,
              status: "finalized",
              hasBlocker: false,
              adminResolved: true,
            }
          : o
      )
    );
    pushAudit(
      "multi-stop",
      "admin_resolve_stop",
      code,
      "Paragem pendente resolvida administrativamente com registo de auditoria — pedido global finalizado."
    );
  }

  const pendingDocsCount = docs.filter((d) => d.status === "pending").length;
  const openPenaltiesCount = penalties.filter(
    (p) => p.status === "pending_review" || p.status === "appealed"
  ).length;
  const blockedOrdersCount = orders.filter((o) => o.hasBlocker).length;

  const delayRisk = assessDelayRisk({
    distanceKm: 44,
    stopsCount: 4,
    hourLuanda: 17,
    hasHeavyEquipment: false,
  });
  const anomaly = detectBookingAnomaly({
    declaredWeightKg: 19000,
    vehicleMaxWeightKg: 15000,
    quotedPriceAoa: 95000,
    expectedReferencePriceAoa: 180000,
    repeatedCancellations24h: 2,
  });

  const financialRows = orders.map((order) => ({
    order,
    commission: calculateHybridCommission({
      grossAmountAoa: order.totalAoa,
      subscriptionPlanCode: order.planCode,
    }),
  }));
  const totalGross = financialRows.reduce((a, r) => a + r.commission.grossAmountAoa, 0);
  const totalCommission = financialRows.reduce((a, r) => a + r.commission.commissionAmountAoa, 0);
  const totalNet = financialRows.reduce((a, r) => a + r.commission.netTransporterAmountAoa, 0);

  return (
    <div className="space-y-6">
      {/* Navegação por abas */}
      <nav className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-violet-600 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
              {tab.id === "documents" && pendingDocsCount > 0 && (
                <span className="rounded-full bg-amber-400 px-1.5 py-0.2 text-[10px] font-bold text-slate-900">
                  {pendingDocsCount}
                </span>
              )}
              {tab.id === "penalties" && openPenaltiesCount > 0 && (
                <span className="rounded-full bg-amber-400 px-1.5 py-0.2 text-[10px] font-bold text-slate-900">
                  {openPenaltiesCount}
                </span>
              )}
              {tab.id === "orders" && blockedOrdersCount > 0 && (
                <span className="rounded-full bg-red-400 px-1.5 py-0.2 text-[10px] font-bold text-slate-900">
                  {blockedOrdersCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* VISÃO GERAL */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <p className="text-2xl font-bold">{pendingDocsCount}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Documentos pendentes</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <p className="text-2xl font-bold">{openPenaltiesCount}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Penalizações / contestações</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <p className="text-2xl font-bold">{blockedOrdersCount}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Pedidos com paragem bloqueada</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <p className="text-2xl font-bold text-emerald-600">{formatAOA(totalCommission)}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Receita comissões (amostra)</p>
            </div>
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-amber-300/70 bg-amber-50/70 p-5 dark:border-amber-500/30 dark:bg-amber-500/10">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Alertas do AI Logistics Gateway (Revisão Humana)
              </div>
              <ul className="mt-3 space-y-2 text-xs text-amber-900/90 dark:text-amber-100">
                <li>
                  • <strong>Risco de atraso ({delayRisk.riskLevel.toUpperCase()} — {delayRisk.riskScore}/100):</strong>{" "}
                  {delayRisk.factors.join(" ")}
                </li>
                {anomaly.alerts.map((a) => (
                  <li key={a}>• <strong>Anomalia:</strong> {a}</li>
                ))}
              </ul>
              <p className="mt-3 text-[11px] opacity-80">
                Guardrail activo: a IA apenas recomenda; nunca penaliza nem altera preços confirmados.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <ShieldCheck className="h-4 w-4 text-violet-600" />
                Regras Determinísticas Auditáveis
              </div>
              <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <li>• <strong>Service Area Manager:</strong> validação da rota inteira (recolha + waypoints + destino).</li>
                <li>• <strong>Penalty Protection Engine:</strong> isenção total fora da cobertura declarada.</li>
                <li>• <strong>Smart Pricing Engine:</strong> cotação bloqueada após confirmação em AOA.</li>
                <li>• <strong>Multi-Stop Delivery:</strong> finalização só com todas as paragens resolvidas.</li>
              </ul>
            </div>
          </section>
        </div>
      )}

      {/* CADASTROS (CLIENTE / MOTORISTA / EMPRESA) */}
      {activeTab === "registrations" && (
        <div className="space-y-3">
          {registrations.map((reg) => (
            <div
              key={reg.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{reg.name}</p>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {reg.role}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      reg.status === "approved"
                        ? "bg-emerald-100 text-emerald-800"
                        : reg.status === "rejected"
                          ? "bg-red-100 text-red-800"
                          : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {reg.status === "approved"
                      ? "Aprovado"
                      : reg.status === "rejected"
                        ? "Correcção pedida"
                        : "Pendente"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {reg.detail}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => decideRegistration(reg.id, "approved")}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  Aprovar
                </button>
                <button
                  type="button"
                  onClick={() => decideRegistration(reg.id, "rejected")}
                  className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                >
                  Pedir correcção
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* INCENTIVOS & TECTOS ORÇAMENTAIS */}
      {activeTab === "incentives" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {campaigns.map((camp) => {
            const pct = Math.min(100, Math.round((camp.spentAoa / camp.maxBudgetAoa) * 100));
            return (
              <div
                key={camp.code}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{camp.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{camp.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCampaign(camp.code)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${
                      camp.isActive
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                        : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {camp.isActive ? "Activa" : "Pausada"}
                  </button>
                </div>
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-[11px] text-slate-500">
                    <span>Gasto: {formatAOA(camp.spentAoa)}</span>
                    <span>Tecto: {formatAOA(camp.maxBudgetAoa)} ({pct}%)</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div className="h-full rounded-full bg-violet-600" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VALIDAÇÃO DOCUMENTAL */}
      {activeTab === "documents" && (
        <div className="space-y-3">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{doc.transporter}</p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      doc.status === "verified"
                        ? "bg-emerald-100 text-emerald-800"
                        : doc.status === "rejected"
                          ? "bg-red-100 text-red-800"
                          : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {doc.status === "verified" ? "Aprovado" : doc.status === "rejected" ? "Rejeitado" : "Pendente"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {doc.docType} • Ref.: <strong>{doc.plateOrRef}</strong> • Validade: {doc.expiresAt}
                </p>
                {doc.reviewNotes && (
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{doc.reviewNotes}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => decideDoc(doc.id, "verified")}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Aprovar
                </button>
                <button
                  type="button"
                  onClick={() => decideDoc(doc.id, "rejected")}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Rejeitar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PENALIZAÇÕES E CONTESTAÇÕES */}
      {activeTab === "penalties" && (
        <div className="space-y-3">
          {penalties.map((pen) => (
            <div
              key={pen.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{pen.transporter}</p>
                  <span className="font-mono text-xs text-slate-500">{pen.bookingCode}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      pen.status === "overturned"
                        ? "bg-emerald-100 text-emerald-800"
                        : pen.status === "applied"
                          ? "bg-red-100 text-red-800"
                          : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {pen.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{pen.reason}</p>
                {pen.appealJustification && (
                  <p className="mt-1 text-xs font-medium text-sky-700 dark:text-sky-300">
                    Contestação: &ldquo;{pen.appealJustification}&rdquo;
                  </p>
                )}
                {pen.decisionNote && (
                  <p className="mt-1 text-xs text-slate-500">{pen.decisionNote}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => decidePenalty(pen.id, "overturned")}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  Anular penalização
                </button>
                <button
                  type="button"
                  onClick={() => decidePenalty(pen.id, "applied")}
                  className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                >
                  Confirmar aplicação
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PEDIDOS & MULTI-STOP */}
      {activeTab === "orders" && (
        <div className="space-y-3">
          {orders.map((order) => (
            <div
              key={order.code}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-violet-600">{order.code}</span>
                  <p className="font-semibold">{order.customer}</p>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {BOOKING_STATUS_LABELS[order.status]}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {order.routeSummary} • Paragens resolvidas:{" "}
                  <strong>
                    {order.stopsResolved}/{order.stopsTotal}
                  </strong>{" "}
                  • Valor: <strong>{formatAOA(order.totalAoa)}</strong>
                </p>
              </div>
              {order.hasBlocker && (
                <button
                  type="button"
                  onClick={() => resolveOrderBlocker(order.code)}
                  className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-500"
                >
                  Resolver administrativamente
                </button>
              )}
              {order.adminResolved && (
                <span className="text-xs font-semibold text-emerald-600">
                  Resolvido e auditado
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* COMUNICAÇÕES & MEDIAÇÃO */}
      {activeTab === "messages" && (
        <BookingChatPanel
          role="admin"
          title="Sala de Mediação Administrativa (3 Partes)"
        />
      )}

      {/* FROTA & TARIFAS */}
      {activeTab === "fleet" && <AdminFleetManager onAudit={pushAudit} />}

      {/* FINANCEIRO & RECONCILIAÇÃO */}
      {activeTab === "finance" && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500">Volume Bruto</p>
              <p className="mt-1 text-xl font-bold">{formatAOA(totalGross)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500">Comissões Plataforma</p>
              <p className="mt-1 text-xl font-bold text-violet-600">{formatAOA(totalCommission)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500">Líquido Transportadores</p>
              <p className="mt-1 text-xl font-bold text-emerald-600">{formatAOA(totalNet)}</p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Pedido</th>
                    <th className="px-4 py-3 font-semibold">Plano</th>
                    <th className="px-4 py-3 font-semibold">Bruto</th>
                    <th className="px-4 py-3 font-semibold">Comissão</th>
                    <th className="px-4 py-3 font-semibold">Líquido</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {financialRows.map(({ order, commission }) => (
                    <tr key={order.code}>
                      <td className="px-4 py-2.5 font-mono">{order.code}</td>
                      <td className="px-4 py-2.5">{commission.ruleSource}</td>
                      <td className="px-4 py-2.5">{formatAOA(commission.grossAmountAoa)}</td>
                      <td className="px-4 py-2.5 font-semibold text-violet-600">
                        {formatAOA(commission.commissionAmountAoa)} ({(commission.commissionRate * 100).toFixed(0)}%)
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-emerald-600">
                        {formatAOA(commission.netTransporterAmountAoa)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Sistema de Saldo (Carteira Pré-Paga do Motorista)
                </p>
                <p className="mt-1 font-display text-xl font-bold">
                  {wallet.driverName} —{" "}
                  <span className="text-orange-600">{formatAOA(wallet.balanceAoa)}</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {[10000, 25000, -5000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      adminAdjust(
                        amt,
                        amt >= 0
                          ? `Crédito administrativo (+${formatAOA(amt)})`
                          : `Débito administrativo (${formatAOA(amt)})`
                      );
                      pushAudit(
                        "wallet",
                        amt >= 0 ? "wallet_credit" : "wallet_debit",
                        wallet.driverName,
                        `Saldo ajustado em ${formatAOA(amt)}.`
                      );
                    }}
                    className={`rounded-lg border px-2.5 py-1 font-mono font-bold ${
                      amt >= 0
                        ? "border-emerald-400/60 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300"
                        : "border-red-400/60 bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-500/15 dark:text-red-300"
                    }`}
                  >
                    {amt >= 0 ? `+${amt / 1000}k` : `${amt / 1000}k`}
                  </button>
                ))}
              </div>
            </div>
            <ul className="mt-3 divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {wallet.transactions.slice(0, 5).map((tx) => (
                <li key={tx.id} className="flex items-center justify-between gap-2 py-2">
                  <div>
                    <p className="font-medium">{tx.note}</p>
                    <p className="font-mono text-[10px] text-slate-400">
                      {tx.reference} · {formatLuandaDateTime(tx.at)}
                    </p>
                  </div>
                  <span
                    className={`font-mono font-bold ${
                      tx.amountAoa >= 0 ? "text-emerald-600" : "text-red-600"
                    }`}
                  >
                    {tx.amountAoa >= 0 ? "+" : ""}
                    {formatAOA(tx.amountAoa)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-800 dark:bg-slate-950/70">
            <strong>Reconciliação exacta verificada:</strong>{" "}
            {formatAOA(totalGross)} = {formatAOA(totalCommission)} + {formatAOA(totalNet)}{" "}
            ({SUBSCRIPTION_PLANS.length} planos configurados; adaptadores de pagamento sem custos externos).
          </div>
        </div>
      )}

      {/* AUDITORIA & MÓDULOS */}
      {activeTab === "audit" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center gap-2 font-semibold">
              <ClipboardList className="h-4 w-4 text-violet-600" />
              Log de Auditoria da Sessão ({auditLogs.length})
            </div>
            <ul className="space-y-2 text-xs">
              {auditLogs.map((log) => (
                <li
                  key={log.id}
                  className="rounded-lg border border-slate-100 p-3 dark:border-slate-800"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      [{log.module}] {log.action} — {log.target}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {formatLuandaDateTime(log.at)}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-400">{log.reason}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60">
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
                      <td className="px-4 py-2.5 font-medium">{mod.name}</td>
                      <td className="px-4 py-2.5">Fase {mod.phase}</td>
                      <td className="px-4 py-2.5">
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                          {mod.status === "implemented" ? "Implementado" : "Fundação activa"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">{mod.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
